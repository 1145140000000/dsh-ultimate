import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runProcess } from '../lib/process-supervisor.js'
import { measureAudioQuality, inspectAudioSafety } from '../lib/audio-quality.js'

test('audio quality measures integrated loudness and true peak without modifying source', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-quality-')); t.after(() => rm(root, { recursive: true, force: true }))
  const audio = join(root, 'tone.wav')
  await runProcess('ffmpeg', ['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=7','-c:a','pcm_s16le',audio], { timeoutMs: 30000 })
  const before = await stat(audio)
  const result = await measureAudioQuality(audio, { allowedRoots: [root] })
  const after = await stat(audio)
  assert.equal(result.ok, true)
  assert.ok(Number.isFinite(result.measurement.integratedLufs))
  assert.ok(Number.isFinite(result.measurement.truePeakDbtp))
  assert.equal(result.modifiedSource, false)
  assert.equal(after.size, before.size)
  assert.equal(result.evidenceSource, 'ffmpeg-loudnorm-measure-only')
})

test('audio quality rejects files outside trusted media roots', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-quality-root-')); t.after(() => rm(root, { recursive: true, force: true }))
  const outside = await mkdtemp(join(tmpdir(), 'dsh-audio-quality-out-')); t.after(() => rm(outside, { recursive: true, force: true }))
  const audio = join(outside, 'x.wav')
  await runProcess('ffmpeg', ['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=7',audio], { timeoutMs: 30000 })
  await assert.rejects(measureAudioQuality(audio, { allowedRoots: [root] }), /outside configured mediaRoots/)
})

test('audio safety inspection reports peak headroom and silence without modifying source', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-safety-')); t.after(() => rm(root, { recursive: true, force: true }))
  const audio = join(root, 'safety.wav')
  await runProcess('ffmpeg', ['-hide_banner','-loglevel','error','-y','-f','lavfi','-i',"aevalsrc=if(lt(t\\,0.5)\\,0\\,if(lt(t\\,1.5)\\,0.95*sin(2*PI*440*t)\\,0)):s=48000:d=2",'-c:a','pcm_s16le',audio], { timeoutMs: 30000 })
  const before = await stat(audio)
  const result = await inspectAudioSafety(audio, { allowedRoots: [root], peakWarningDbfs: -1, minimumSilenceSec: 0.2 })
  const after = await stat(audio)
  assert.equal(result.ok, true)
  assert.ok(Number.isFinite(result.metrics.peakDbfs))
  assert.ok(Number.isFinite(result.metrics.rmsDbfs))
  assert.ok(Number.isFinite(result.metrics.dcOffset))
  assert.ok(result.silence.length >= 1)
  assert.ok(result.warnings.some(item => item.code === 'PEAK_HEADROOM_LOW'))
  assert.equal(result.modifiedSource, false)
  assert.equal(after.size, before.size)
  assert.equal(result.evidenceSource, 'ffmpeg-astats-silencedetect-measure-only')
})

test('audio safety inspection rejects paths outside configured media roots', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-safety-root-')); t.after(() => rm(root, { recursive: true, force: true }))
  const outside = await mkdtemp(join(tmpdir(), 'dsh-audio-safety-out-')); t.after(() => rm(outside, { recursive: true, force: true }))
  const audio = join(outside, 'x.wav')
  await runProcess('ffmpeg', ['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=1',audio], { timeoutMs: 30000 })
  await assert.rejects(inspectAudioSafety(audio, { allowedRoots: [root] }), /outside configured mediaRoots/)
})
