import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  buildBeatCutEditPlan,
  buildAudioContinuityFilter,
  validateBeatCutEditPlan,
  executePostEdit,
  XFADE_TRANSITIONS,
  POST_FX_PRESETS,
} from '../lib/post-editor.js'
import { runProcess } from '../lib/process-supervisor.js'

test('post-editor: compiles beat-cut xfade + speed-ramp + AE post-fx filter_complex and executes real FFmpeg edit', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-post-edit-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  assert.ok(XFADE_TRANSITIONS.includes('circleopen'))
  assert.ok(POST_FX_PRESETS['cyber-rgb'])

  const clipA = join(dir, 'clipA.mp4')
  const clipB = join(dir, 'clipB.mp4')
  const outMp4 = join(dir, 'edited.mp4')

  await runProcess('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=24:duration=1.5', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', clipA])
  await runProcess('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'smptebars=size=320x180:rate=24:duration=1.5', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', clipB])

  const plan = buildBeatCutEditPlan({
    clips: [
      { path: clipA, startSec: 0, durationSec: 1.2 },
      { path: clipB, startSec: 0, durationSec: 1.2 },
    ],
    bpm: 128,
    transition: 'circleopen',
    transitionSec: 0.25,
    speedRamp: 'ae-whip',
    postFx: 'cyber-rgb',
    width: 320,
    height: 180,
    fps: 24,
  })
  assert.equal(plan.ok, true)
  assert.ok(plan.filterComplex.includes('xfade=transition=circleopen'))
  assert.ok(plan.filterComplex.includes('rgbashift'))

  const res = await executePostEdit({
    plan,
    outputPath: outMp4,
    allowedRoots: [dir],
  })
  assert.equal(res.ok, true)
  const vStream = res.probe.streams.find(s => s.codec_type === 'video')
  assert.equal(vStream.width, 320)
  assert.equal(vStream.height, 180)
  assert.ok(Number(res.probe.format.duration) > 1.2)
})

test('post-editor: clamps xfade duration on short speed-ramped clips, normalizes PTS, and validates odd dimensions', () => {
  const plan = buildBeatCutEditPlan({
    clips: [
      { path: '/tmp/a.mp4', startSec: 1.5, durationSec: 0.6, speedRamp: 'ae-whip' },
      { path: '/tmp/b.mp4', startSec: 0.4, durationSec: 0.6, speedRamp: 'unknown-mode' },
      { path: '/tmp/c.mp4', startSec: 0, durationSec: 1.0, speedRamp: 'slow-mo-drop' },
    ],
    transition: 'rotate',
    transitionSec: 0.8,
    width: 321,
    height: 181,
    fps: 0,
  })
  assert.equal(plan.ok, true)
  assert.equal(plan.width, 320)
  assert.equal(plan.height, 180)
  assert.equal(plan.fps, 1)
  assert.ok(plan.filterComplex.includes('setpts=PTS-STARTPTS'))
  assert.equal(plan.clips[1].speedRamp, 'linear')
  assert.ok(plan.warnings.length >= 2)
  assert.equal(plan.xfadeSteps.length, 2)
  assert.ok(plan.xfadeSteps[0].durationSec < 0.8)
  assert.ok(plan.xfadeSteps[1].offsetSec > plan.xfadeSteps[0].offsetSec)
  assert.notEqual(plan.xfadeSteps[0].transition, plan.xfadeSteps[1].transition)
  assert.equal(validateBeatCutEditPlan(plan).ok, true)
})

test('post-editor: executes real FFmpeg edit with external audio continuity fade-in/out & peak limiter', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-post-audio-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const clipA = join(dir, 'a.mp4')
  const clipB = join(dir, 'b.mp4')
  const wav = join(dir, 'bgm.wav')
  const outMp4 = join(dir, 'muxed.mp4')

  await runProcess('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=24:duration=1.2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', clipA])
  await runProcess('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'color=c=blue:size=320x180:rate=24:duration=1.2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', clipB])
  await runProcess('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2.5', '-c:a', 'pcm_s16le', wav])

  const plan = buildBeatCutEditPlan({
    clips: [
      { path: clipA, startSec: 0, durationSec: 1.0 },
      { path: clipB, startSec: 0, durationSec: 1.0 },
    ],
    transitionSec: 0.2,
    width: 320,
    height: 180,
    fps: 24,
  })
  const audioFilter = buildAudioContinuityFilter({ durationSec: plan.estimatedDurationSec, fadeInSec: 0.05, fadeOutSec: 0.15 })
  assert.ok(audioFilter.includes('afade=t=in'))
  assert.ok(audioFilter.includes('afade=t=out'))
  assert.ok(audioFilter.includes('alimiter=limit=0.891'))

  const res = await executePostEdit({
    plan,
    outputPath: outMp4,
    audioPath: wav,
    audioFadeInSec: 0.05,
    audioFadeOutSec: 0.15,
    allowedRoots: [dir],
  })
  assert.equal(res.ok, true)
  assert.equal(res.hasAudio, true)
  assert.ok(res.audioFilterApplied.includes('alimiter=limit=0.891'))
  assert.ok(res.probe.streams.some(s => s.codec_type === 'video'))
  assert.ok(res.probe.streams.some(s => s.codec_type === 'audio'))
})

test('post-editor: validateBeatCutEditPlan and executePostEdit reject broken plans and symlink audio', async t => {
  assert.equal(buildBeatCutEditPlan({ clips: [] }).ok, false)
  const broken = validateBeatCutEditPlan({
    ok: true,
    clips: [{ index: 0, path: 'a.mp4', durationSec: 1 }],
    estimatedDurationSec: 1,
    filterComplex: '[0:v][1:v]xfade=transition=circleopen:duration=0.5:offset=0.5[vx];[vx][2:v]xfade=transition=circleopen:duration=0.5:offset=0.4[vout]',
  })
  assert.equal(broken.ok, false)
  assert.ok(broken.errors.includes('NON_MONOTONIC_OR_INVALID_XFADE_OFFSET'))

  const dir = await mkdtemp(join(tmpdir(), 'dsh-post-sec-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const realClip = join(dir, 'clip.mp4')
  const realAudio = join(dir, 'real.wav')
  const symAudio = join(dir, 'link.wav')
  await writeFile(realClip, 'stub')
  await writeFile(realAudio, 'stub')
  await symlink(realAudio, symAudio)

  const plan = buildBeatCutEditPlan({ clips: [{ path: realClip, durationSec: 1 }] })
  await assert.rejects(
    () => executePostEdit({ plan, outputPath: join(dir, 'out.mp4'), audioPath: symAudio, allowedRoots: [dir], processRunner: async () => ({ stdout: '{}' }) }),
    /regular non-symlink file/,
  )
})
