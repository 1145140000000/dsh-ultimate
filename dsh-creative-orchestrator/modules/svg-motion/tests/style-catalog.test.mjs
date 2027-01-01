import test from 'node:test'
import assert from 'node:assert/strict'
import { compactStyles, compactRhythms, STYLES } from '../styles.js'

test('settings catalog contains one visual thumbnail family for every style', () => {
  const rows = compactStyles()
  assert.equal(rows.length, 26)
  assert.equal(new Set(rows.map((row) => row.id)).size, 26)
  assert.ok(rows.every((row) => typeof row.previewKind === 'string' && row.previewKind.length > 0))
  assert.ok(rows.every((row) => row.palette && row.typography && row.layout && row.motion && row.post))
})

test('thumbnail catalog fields are bounded and preserve the actual style parameters', () => {
  const rows = compactStyles()
  for (const row of rows) {
    const source = STYLES.find((style) => style.id === row.id)
    assert.equal(row.palette.bg, source.palette.bg)
    assert.equal(row.typography.heading, source.type.heading)
    assert.equal(row.layout.focus, source.layout.focus)
    assert.deepEqual(row.motion.motifs, source.motion.motifs)
    assert.deepEqual(row.transitions, source.transitions)
    assert.equal(Object.hasOwn(row, 'promptTail'), false)
    assert.equal(Object.hasOwn(row, 'source'), false)
  }
})

test('rhythm catalog remains unchanged and complete', () => {
  const rhythms = compactRhythms()
  assert.equal(rhythms.length, 7)
  assert.ok(rhythms.some((row) => row.id === 'none'))
})
