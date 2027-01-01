import test from 'node:test'
import assert from 'node:assert/strict'
import { SEMANTIC_MOTION_RULES, resolveSemanticMotionIntent } from '../semantic-motion-mapper.js'

test('SEMANTIC_MOTION_RULES covers all 12 everyday intent categories with workflowIds and anti-patterns', () => {
  assert.equal(SEMANTIC_MOTION_RULES.length, 12)
  for (const r of SEMANTIC_MOTION_RULES) {
    assert.ok(r.triggers.length >= 4)
    assert.ok(r.workflowIds.length >= 1)
    assert.ok(r.cameraGrammar && r.visualGrammar && r.easing)
    assert.ok(Array.isArray(r.forbid) && r.forbid.length >= 1)
  }
})

test('resolveSemanticMotionIntent maps casual user phrases to matching high-tier AE workflows', () => {
  const m1 = resolveSemanticMotionIntent('帮我做个宇宙感又很燃的卡点视频')
  assert.ok(m1.some((x) => x.id === 'sci-fi-cosmos'))
  assert.ok(m1.some((x) => x.id === 'hype-beat-hypercut'))

  const m2 = resolveSemanticMotionIntent('我想做个微信聊天吐槽段子')
  assert.equal(m2[0].id, 'chat-ui-drama')
  assert.ok(m2[0].workflowIds.includes('chat-ui-typewriter-drama'))

  const m3 = resolveSemanticMotionIntent('让这张插画照片动起来带点3D视差')
  assert.equal(m3[0].id, 'static-photo-to-3d')
  assert.ok(m3[0].workflowIds.includes('depth-map-2d-to-3d-parallax'))
})
