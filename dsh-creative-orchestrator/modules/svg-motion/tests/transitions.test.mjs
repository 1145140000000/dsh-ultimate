import assert from 'node:assert/strict'
import { TRANSITIONS } from '../transitions.js'

assert.deepEqual(Object.keys(TRANSITIONS), ['A','B','C','D','E','F','G','H','I','J','K','L','M'])
for (const [id, item] of Object.entries(TRANSITIONS)) {
  assert.equal(item.id, id)
  assert.ok(item.name)
  assert.ok(item.use)
  assert.ok(item.spec)
  assert.ok(Array.isArray(item.keys) && item.keys.length > 0)
}
assert.match(TRANSITIONS.G.spec, /6–10/)
assert.match(TRANSITIONS.H.spec, /最近邻/)
assert.match(TRANSITIONS.I.spec, /强拍/)
assert.match(TRANSITIONS.J.spec, /scaleY/)
console.log('transition tests: 24 assertions passed')
