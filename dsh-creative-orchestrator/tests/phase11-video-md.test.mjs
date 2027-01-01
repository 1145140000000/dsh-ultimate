import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDeepStudyReport, formatLayeredVideoMd } from '../modules/atomstudy/src/motion-deep-analysis.js'
import { REFERENCE_DESIGN_SOURCES } from '../lib/aesthetic-search-guide.js'

test('formatLayeredVideoMd outputs selective token-saving VIDEO.md layers', () => {
  const report = buildDeepStudyReport({
    frameStats: [{ meanLuma: 245, meanSat: 0.01 }, { meanLuma: 20, meanSat: 0.01 }, { meanLuma: 240, meanSat: 0.01 }],
    sharpnessCurve: [100, 20, 95],
    motionDeltas: [2, 48, 30, 10, 2],
    fps: 30,
    audioMeta: { bpm: 128 },
  })

  const full = formatLayeredVideoMd(report, { title: 'Test Ref', sourceUrl: 'https://example.com/v' })
  assert.equal(full.ok, true)
  assert.equal(full.format, 'VIDEO.md')
  assert.ok(full.markdown.includes('## [layer:summary]'))
  assert.ok(full.markdown.includes('## [layer:strobe]'))
  assert.ok(full.markdown.includes('## [layer:motion]'))
  assert.ok(full.markdown.includes('## [layer:remake]'))

  const compact = formatLayeredVideoMd(report, { title: 'Test Ref', includeLayers: ['summary', 'strobe'] })
  assert.ok(compact.markdown.includes('## [layer:summary]'))
  assert.ok(compact.markdown.includes('## [layer:strobe]'))
  assert.ok(!compact.markdown.includes('## [layer:motion]'))
  assert.ok(compact.markdown.length < full.markdown.length)
})

test('aesthetic-search-guide registers Phase 11 discovered repos', () => {
  for (const domain of [
    'github.com/nexu-io/openmotion',
    'github.com/mromidev/claude-animated-shorts',
    'github.com/soCzech/TransNetV2',
    'github.com/Gruver87/dup-presenter',
  ]) {
    assert.ok(REFERENCE_DESIGN_SOURCES.some(r => r.domain === domain), domain)
  }
})
