import test from 'node:test'
import assert from 'node:assert/strict'
import { buildBeatCutEditPlan } from '../lib/post-editor.js'
import { synthesizeBeatAudio } from '../lib/procedural-beat-synth.js'
import { buildSequenceTimelineHtml, compileSequenceTimeline } from '../lib/sequence-composer.js'
import { compileVideoWorkflow } from '../lib/video-presets.js'

test('P0-1: sequence-composer scales typography to width and supports engine=external', () => {
  const html1080 = buildSequenceTimelineHtml({ topic: 'TEST', width: 1920, height: 1080, durationSec: 4 })
  // 1920 * 0.075 = 144px
  assert.match(html1080, /font-size:144px/)

  const customHtml = '<!doctype html><html><body><script>window.renderFrame=function(t){};</script></body></html>'
  const ext = buildSequenceTimelineHtml({ engine: 'external', externalHtml: customHtml })
  assert.equal(ext, customHtml)
})

test('P0-2: post-editor allows transitionSec=0 hard-cut concat with exact duration and estimatedFrames', () => {
  const plan = buildBeatCutEditPlan({
    clips: [
      { path: '/tmp/a.mp4', durationSec: 6.0, speedRamp: 'linear' },
      { path: '/tmp/b.mp4', durationSec: 24.0, speedRamp: 'linear' },
    ],
    transitionSec: 0,
    fps: 30,
  })
  assert.equal(plan.ok, true)
  assert.equal(plan.transitionSec, 0)
  assert.equal(plan.estimatedDurationSec, 30)
  assert.equal(plan.estimatedFrames, 900)
  assert.match(plan.filterComplex, /concat=n=2:v=1:a=0\[vx\]/)
})

test('P0-3: procedural-beat-synth limits peak <= 0.891 (-1.0 dBTP ceiling)', () => {
  const res = synthesizeBeatAudio({ durationSec: 2.0, bpm: 120 })
  const pcm = res.wavBuffer.subarray(44)
  let maxAbs = 0
  for (let i = 0; i < pcm.length; i += 2) {
    const sample = pcm.readInt16LE(i) / 32768
    if (Math.abs(sample) > maxAbs) maxAbs = Math.abs(sample)
  }
  assert.ok(maxAbs <= 0.892, `expected peak <= 0.892 (-1 dBTP), got ${maxAbs}`)
})

test('P1-4: ae-lyric-mv workflow includes final-qa integrity check step', () => {
  const wf = compileVideoWorkflow('ae-lyric-mv')
  assert.ok(wf.steps.some((s) => s.id === 'final-qa' && s.tool === 'creative_video_integrity_analyze'))
})

test('P2: lyricCues with unrecognized fields emit explicit warnings instead of failing silently', () => {
  const seq = compileSequenceTimeline({
    lyricCues: [{ t: 1.0, text: 'Hello', sub: 'world' }],
  })
  assert.ok(Array.isArray(seq.warnings) && seq.warnings.length >= 1)
  assert.ok(seq.warnings.some((w) => w.includes('unrecognized field')))
})
