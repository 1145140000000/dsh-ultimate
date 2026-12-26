import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMotionMdTemplate, parseMotionMdSections, buildHtmlTrackAttributes } from '../lib/motion-md-spec.js'
import { REFERENCE_DESIGN_SOURCES } from '../lib/aesthetic-search-guide.js'

test('MOTION.md builder and parser round-trip all required sections', () => {
  const built = buildMotionMdTemplate({
    title: 'Portal Reveal',
    sourceRef: 'ref_video.mp4',
    keep: ['镜面扩张路径', '缓动曲线'],
    replace: ['标题文案', '主色板'],
    timingBeats: [
      { startSec: 0, endSec: 1.5, label: '入场' },
      { startSec: 1.5, endSec: 4, label: '穿门揭晓' },
    ],
  })
  assert.equal(built.ok, true)
  assert.equal(built.format, 'MOTION.md')

  const parsed = parseMotionMdSections(built.markdown)
  assert.equal(parsed.ok, true)
  assert.deepEqual(parsed.missingSections, [])
  assert.equal(parsed.sections.Keep.length, 2)
  assert.equal(parsed.sections.Replace.length, 2)
  assert.equal(parsed.sections.Timing.length, 2)

  const partial = parseMotionMdSections('## Keep\n- camera path\n')
  assert.equal(partial.ok, false)
  assert.ok(partial.missingSections.includes('Replace'))
})

test('buildHtmlTrackAttributes generates clean HyperFrames-compatible timing attributes', () => {
  const attrs = buildHtmlTrackAttributes({ startSec: 1.25, durationSec: 3.5, track: 'overlay-1', layer: 2 })
  assert.equal(attrs['data-start'], '1.25')
  assert.equal(attrs['data-duration'], '3.5')
  assert.equal(attrs['data-track'], 'overlay-1')
  assert.equal(attrs['data-layer'], '2')
  assert.equal(attrs.toAttrString(), 'data-start="1.25" data-duration="3.5" data-track="overlay-1" data-layer="2"')
})

test('aesthetic-search-guide includes thuann-vn/claude-3d-animated-shorts', () => {
  assert.ok(REFERENCE_DESIGN_SOURCES.some(r => r.domain === 'github.com/thuann-vn/claude-3d-animated-shorts'))
})
