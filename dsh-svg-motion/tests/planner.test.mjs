import assert from 'node:assert/strict'
import { buildConservativePlan, runPlanner, validatePlan } from '../planner.js'

const fallback = buildConservativePlan({ goal: '制作一支 15 秒 SVG 科普短片' }, 'offline')
assert.equal(validatePlan(fallback).ok, true)
assert.equal(fallback.steps.length, 5)
assert.match(fallback.steps[2].verification, /歌词\/字幕碰撞为 0/)

const validModelPlan = {
  schemaVersion: 1,
  title: '测试计划',
  summary: '按照需求、简报、分镜、渲染和验收五步执行。',
  assumptions: [],
  steps: [
    { id: 'S1', title: '需求', action: '梳理需求', expectedOutput: '需求表', verification: '逐项核对', dependsOn: [] },
    { id: 'S2', title: '设计', action: '生成简报', expectedOutput: '简报', verification: '检查字段', dependsOn: ['S1'] },
    { id: 'S3', title: '验收', action: '运行 QA', expectedOutput: 'QA 报告', verification: '检查指标', dependsOn: ['S2'] },
  ],
  acceptanceCriteria: ['交付物可运行'],
  risks: [],
}
assert.equal(validatePlan(validModelPlan).ok, true)
assert.equal(validatePlan({ ...validModelPlan, steps: [] }).ok, false)
assert.equal(validatePlan({ ...validModelPlan, summary: 'x'.repeat(181) }).ok, false)
assert.equal(validatePlan({ ...validModelPlan, steps: validModelPlan.steps.map((s, i) => ({ ...s, dependsOn: i === 0 ? ['S3'] : s.dependsOn })) }).ok, false)

const noRoute = await runPlanner({}, {}, { goal: 'test' })
assert.equal(noRoute.status, 'degraded')
assert.equal(noRoute.reason, 'no-route')

const fakeCtx = {
  llm: {
    async *stream(options) {
      assert.equal(options.provider, 'strong-provider')
      assert.equal(options.model, 'reasoning-model')
      assert.equal(options.maxTokens, 1600)
      assert.ok(options.signal instanceof AbortSignal)
      const serialized = JSON.stringify(validModelPlan)
      yield { type: 'text-delta', index: 0, text: serialized }
    },
  },
}
const planned = await runPlanner(fakeCtx, { provider: 'strong-provider', model: 'reasoning-model' }, { goal: 'test' })
assert.equal(planned.status, 'planned')
assert.deepEqual(planned.plan, validModelPlan)

const malformedCtx = { llm: { async *stream() { yield { type: 'text-delta', text: '{bad json' } } } }
const degraded = await runPlanner(malformedCtx, { provider: 'p', model: 'm' }, { goal: 'test' })
assert.equal(degraded.status, 'degraded')
assert.equal(validatePlan(degraded.plan).ok, true)

console.log('planner tests: 13 assertions passed')
