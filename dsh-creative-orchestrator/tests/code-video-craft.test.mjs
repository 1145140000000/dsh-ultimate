import test from 'node:test'
import assert from 'node:assert/strict'

import {
  CRAFT_GUIDES,
  listCraftGuides,
  buildVideoProductionSpec,
  planIncrementalVideoRevision,
  buildVerifyReport,
} from '../lib/code-video-craft.js'

test('CRAFT_GUIDES exposes all 8 craft guides with pure-time rules and pitfalls', () => {
  const all = listCraftGuides()
  assert.equal(all.ok, true)
  assert.equal(all.count, 8)
  for (const g of Object.values(CRAFT_GUIDES)) {
    assert.ok(g.pureTimeRule.length > 10)
    assert.ok(Array.isArray(g.layoutRules) && g.layoutRules.length >= 2)
    assert.ok(Array.isArray(g.pitfalls) && g.pitfalls.length >= 2)
  }
  const single = listCraftGuides('simulations')
  assert.equal(single.ok, true)
  assert.match(single.guide.pureTimeRule, /frame = f\(t\)/)
})

test('buildVideoProductionSpec expands short idea into explicit SPEC.md with f(t) contract', () => {
  const res = buildVideoProductionSpec({
    idea: '用 3D 运镜与物理曲线演示弹簧阻尼原理',
    craftType: 'simulations',
    styleCard: '08',
    durationSec: 12,
    fps: 30,
  })
  assert.equal(res.ok, true)
  assert.equal(res.spec.technical.totalFrames, 360)
  assert.equal(res.spec.styleCard.code, '08')
  assert.ok(res.spec.shots.length >= 3)
  assert.match(res.specMarkdown, /# SPEC\.md/)
  assert.match(res.specMarkdown, /frame = f\(t\)/)
})

test('planIncrementalVideoRevision isolates affected frame ranges and buildVerifyReport records evidence', () => {
  const { spec } = buildVideoProductionSpec({
    idea: '产品发布 3D 动画',
    craftType: 'scenes-3d',
    durationSec: 12,
    fps: 30,
  })
  const rev = planIncrementalVideoRevision({
    spec,
    shotIds: [spec.shots[1].id],
    changeNote: '调大第 2 镜标题字号',
    changedDimensions: ['字号', '配色'],
  })
  assert.equal(rev.ok, true)
  assert.equal(rev.incrementalOnly, true)
  assert.equal(rev.affectedSegments.length, 1)
  assert.ok(rev.estimatedRenderSavingsRatio > 0.5)
  assert.equal(rev.warnings.length, 1)

  const ver = buildVerifyReport({
    spec,
    outputVideoPath: 'out/final.mp4',
    contactSheetPath: 'out/sheet.png',
    checks: [
      { name: '静态语法检查', status: 'pass', evidence: '281 files passed' },
      { name: '真实宿主 E2E 渲染', status: 'untested', evidence: '待目标环境实机运行' },
    ],
  })
  assert.equal(ver.ok, true)
  assert.equal(ver.summary.passedCount, 1)
  assert.equal(ver.summary.pendingCount, 1)
  assert.match(ver.verifyMarkdown, /# VERIFY\.md/)
})
