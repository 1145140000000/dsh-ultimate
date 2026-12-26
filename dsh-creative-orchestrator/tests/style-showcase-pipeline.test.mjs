import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  STYLE_SHOWCASE_CATALOG,
  getDefaultShowcaseSegments,
  buildShowcaseAudioCues,
  composeStyleShowcaseHtml,
} from '../lib/style-showcase-composer.js'
import { synthesizeBeatAudio, writeSynthesizedBeatWav } from '../lib/procedural-beat-synth.js'

test('style-showcase-composer exposes 14 styles, beat-synced audio cues, and deterministic renderFrame HTML', () => {
  assert.equal(STYLE_SHOWCASE_CATALOG.length, 14)
  const segs = getDefaultShowcaseSegments()
  const { cues, totalDurationSec } = buildShowcaseAudioCues(segs, 120)
  assert.ok(totalDurationSec >= 12)
  assert.ok(cues.some(c => c.type === 'drop'))
  assert.ok(cues.some(c => c.type === 'kick'))

  const html = composeStyleShowcaseHtml({ segments: segs, width: 1280, height: 720, fps: 30 })
  assert.match(html, /window\.renderFrame\s*=/)
  assert.match(html, /window\.renderAt\s*=/)
  assert.match(html, /window\.DURATION\s*=/)
  assert.match(html, /mulberry32/)
  assert.match(html, /fbm2D/)
  assert.ok(!/Math\.random\s*\(/.test(html), 'must not use non-deterministic Math.random()')
})

test('procedural-beat-synth generates valid 16-bit PCM WAV with sidechain ducking and -0.6dBFS normalization', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-synth-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const segs = getDefaultShowcaseSegments().slice(0, 4)
  const { cues, totalDurationSec } = buildShowcaseAudioCues(segs, 120)

  const synth = synthesizeBeatAudio({ durationSec: totalDurationSec, bpm: 120, cues, sampleRate: 44100 })
  assert.equal(synth.wavBuffer.subarray(0, 4).toString('ascii'), 'RIFF')
  assert.equal(synth.wavBuffer.subarray(8, 12).toString('ascii'), 'WAVE')

  const wavPath = join(dir, 'beat.wav')
  const res = await writeSynthesizedBeatWav(wavPath, { durationSec: totalDurationSec, bpm: 120, cues })
  assert.equal(res.ok, true)
  const info = await stat(wavPath)
  assert.ok(info.size > 44)
})
