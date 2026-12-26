import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDirectorPlan } from '../lib/director.js'
import { composeVisualNarrativeHtml } from '../lib/visual-narrative-composer.js'
import { createChromiumWebGLRendererAdapter } from '../lib/chromium-webgl-renderer.js'

test('composeVisualNarrativeHtml compiles a 3-minute 12-mode plan with AE easing and subtitle cues', async () => {
  const plan = buildDirectorPlan({ topic: '3-Min Showcase', durationSec: 180, fps: 24 })
  const composed = composeVisualNarrativeHtml(plan, {
    stylePreset: 'editorial',
    subtitleCues: [{ startSec: 0.5, endSec: 3.5, text: 'Test lyric line' }],
  })
  assert.equal(composed.ok, true)
  assert.equal(composed.shotCount, 12)
  assert.equal(composed.distinctModes.length, 12)
  assert.equal(composed.subtitleCueCount, 1)
  assert.match(composed.html, /easeSpring/)
  assert.match(composed.html, /window\.renderAt/)
  assert.doesNotMatch(composed.html, /Math\.random\s*\(|Date\.now\s*\(/)

  const adapter = createChromiumWebGLRendererAdapter()
  const validation = await adapter.validate({
    width: composed.width, height: composed.height, fps: composed.fps, durationFrames: composed.durationFrames, html: composed.html,
  })
  assert.equal(validation.ok, true, validation.errors?.join('; '))
})
