import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyTool, buildToolTaxonomy, exposurePlan } from '../lib/tool-taxonomy.js'

test('v80 parsers group under parse system, lazy', () => {
  assert.equal(classifyTool({ name: 'kazumi_search' }).system, 'parse')
  assert.equal(classifyTool({ name: 'douyin_resolve' }).function, 'short-video')
  assert.equal(classifyTool({ name: 'audio_source_search' }).lazy, true)
  assert.equal(classifyTool({ name: 'text_animation' }).system, 'create')
  assert.equal(classifyTool({ name: 'mystery' }).matched, false)
})
test('v80 taxonomy tree + exposure hides lazy until activated', () => {
  const tax = buildToolTaxonomy([{ name: 'kazumi_search' }, { name: 'text_animation' }, { name: 'colab_render' }])
  assert.equal(tax.total, 3); assert.equal(tax.lazyCount, 2); assert.equal(tax.residentCount, 1)
  const plan = exposurePlan(tax, {})
  assert.deepEqual(plan.visible, ['text_animation'])
  const active = exposurePlan(tax, { activeGroups: ['parse'] })
  assert.ok(active.visible.includes('kazumi_search'))
  assert.equal(exposurePlan(tax, { budgetTokens: 10 }).ok, false)
})
