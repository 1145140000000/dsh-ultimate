import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { synthesizeBeatAudioWav } from '../lib/beat-audio-synth.js'
import { buildCaptureExecutionSpec } from '../lib/frame-capture-runner.js'
import { buildRenderCapturePlan } from '../lib/render-capture-plan.js'

function windowRms(wavBuf, sampleRate, startSec, endSec) {
  const s0 = Math.max(0, Math.floor(startSec * sampleRate))
  const s1 = Math.min((wavBuf.length - 44) / 4, Math.floor(endSec * sampleRate))
  let sumSq = 0
  let count = 0
  for (let i = s0; i < s1; i++) {
    const l = wavBuf.readInt16LE(44 + i * 4) / 32767
    const r = wavBuf.readInt16LE(44 + i * 4 + 2) / 32767
    sumSq += l * l + r * r
    count += 2
  }
  return count ? Math.sqrt(sumSq / count) : 0
}

test('v359 synthesizeBeatAudioWav produces valid 16-bit stereo PCM WAV normalized to -1 dBFS', () => {
  const res = synthesizeBeatAudioWav({
    durationSec: 2,
    bpm: 128,
    sampleRate: 44100,
    cutTimes: [0.65, 1.35],
    dropTimes: [0.9],
  })
  assert.equal(res.sampleRate, 44100)
  assert.equal(res.channels, 2)
  assert.equal(res.durationSec, 2)
  assert.equal(res.cutSfxCount, 2)
  assert.equal(res.dropCount, 1)
  assert.ok(res.peakDb <= -0.9 && res.peakDb >= -1.2, `expected peakDb ≈ -1 dBFS, got ${res.peakDb}`)

  const b = res.wavBuffer
  assert.equal(b.toString('ascii', 0, 4), 'RIFF')
  assert.equal(b.toString('ascii', 8, 12), 'WAVE')
  assert.equal(b.toString('ascii', 12, 16), 'fmt ')
  assert.equal(b.readUInt16LE(20), 1) // PCM
  assert.equal(b.readUInt16LE(22), 2) // stereo
  assert.equal(b.readUInt32LE(24), 44100)
  assert.equal(b.readUInt16LE(34), 16) // 16-bit
  assert.equal(b.toString('ascii', 36, 40), 'data')
  assert.equal(b.length, 44 + 2 * 44100 * 4)
})

test('v359 synthesizeBeatAudioWav aligns energy peaks to cutTimes and dropTimes', () => {
  const res = synthesizeBeatAudioWav({
    durationSec: 2,
    bpm: 120,
    sampleRate: 22050,
    cutTimes: [1.0],
    dropTimes: [1.5],
  })
  const quietIntro = windowRms(res.wavBuffer, 22050, 0.25, 0.35)
  const cutWindow = windowRms(res.wavBuffer, 22050, 0.96, 1.08)
  const dropWindow = windowRms(res.wavBuffer, 22050, 1.5, 1.65)
  assert.ok(cutWindow > quietIntro, `cutWindow (${cutWindow}) should exceed quietIntro (${quietIntro})`)
  assert.ok(dropWindow > quietIntro, `dropWindow (${dropWindow}) should exceed quietIntro (${quietIntro})`)
})

test('v359 synthesizeBeatAudioWav clamps NaN/±Infinity and caps duration <= 120s', () => {
  const res = synthesizeBeatAudioWav({
    durationSec: Infinity,
    bpm: NaN,
    sampleRate: -50,
    cutTimes: [NaN, -1, 500],
    dropTimes: [Infinity],
  })
  assert.equal(res.durationSec, 2)
  assert.equal(synthesizeBeatAudioWav({ durationSec: 999, sampleRate: 8000 }).durationSec, 120)
  assert.equal(res.sampleRate, 8000)
  assert.equal(res.cutSfxCount, 0)
  assert.equal(res.dropCount, 0)
  assert.ok(Number.isFinite(res.peakDb))
})

test('v359 buildCaptureExecutionSpec appends safe AAC mux flags and blocks bad audioPath', () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'dsh-v359-'))
  try {
    const plan = buildRenderCapturePlan({ durationSec: 2, fps: 12, width: 1280, height: 720 })
    const spec = buildCaptureExecutionSpec(plan, {
      allowedRoot: tmpDir,
      outDir: 'frames',
      audioPath: 'frames/audio-track.wav',
      mp4Path: 'out.mp4',
    })
    assert.equal(spec.hasAudio, true)
    assert.ok(spec.ffmpegArgs.includes('-c:a'))
    assert.ok(spec.ffmpegArgs.includes('aac'))
    assert.ok(spec.ffmpegArgs.includes('-shortest'))
    assert.ok(!spec.ffmpegArgs.includes('-frames:v'), 'must omit -frames:v when -shortest is used with audio')
    assert.ok(!spec.ffmpegArgs.some((a) => /[\0\r\n;]/.test(a)))

    assert.throws(
      () => buildCaptureExecutionSpec(plan, { allowedRoot: tmpDir, outDir: 'frames', audioPath: '../escape.wav' }),
      /escapes allowedRoot/
    )
    assert.throws(
      () => buildCaptureExecutionSpec(plan, { allowedRoot: tmpDir, outDir: 'frames', audioPath: 'bad\0.wav' }),
      /control characters/
    )
    assert.throws(
      () => buildCaptureExecutionSpec(plan, { allowedRoot: tmpDir, outDir: 'frames', audioPath: '-evil.wav' }),
      /must not start with/
    )
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
})
