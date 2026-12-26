import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  toRationalTime,
  rationalTimeToFrames,
  buildVideoRenderGraph,
} from '../lib/render-graph.js'
import {
  createVideoTimeline,
  addVideoTrack,
  addVideoClip,
  setVideoClipDisabled,
  addVideoMarker,
  removeVideoMarker,
  undoVideoTimeline,
  compileVideoTimeline,
} from '../lib/video-edit-project.js'
import { compileVideoTimelineRender, renderVideoTimeline } from '../lib/video-timeline-renderer.js'
import { createAudioProject, addAudioTrack, addAudioClip } from '../lib/audio-edit-project.js'

test('RationalTime converts frame coordinates deterministically across standard and fractional rates', () => {
  const rt30 = toRationalTime(2.0, 30)
  assert.equal(rt30.value, 60)
  assert.equal(rationalTimeToFrames(rt30, 60), 120)

  const rtNtsc = toRationalTime(1.001, 30000 / 1001)
  assert.equal(rtNtsc.value, 30)
})

test('clip disable, markers, and dip transitions preserve revision history and build deterministic Render Graph', () => {
  let tl = createVideoTimeline({ fps: 8, durationSec: 2 })
  tl = addVideoTrack(tl, { id: 'v1', kind: 'video', name: 'Main' })
  tl = addVideoClip(tl, 'v1', {
    id: 'c1', assetId: 'a1', startSec: 0, durationSec: 2, sourceInSec: 0, sourceOutSec: 2,
    transitionIn: { type: 'dip-to-black', durationSec: 0.25 },
    transitionOut: { type: 'dip-to-white', durationSec: 0.25 },
  })
  tl = addVideoMarker(tl, { id: 'm1', timeSec: 1.0, label: 'Beat Drop' })
  assert.equal(tl.markers.length, 1)
  tl = setVideoClipDisabled(tl, 'c1', true)
  assert.equal(tl.tracks[0].clips[0].disabled, true)

  const edlDisabled = compileVideoTimeline(tl)
  const graphEmpty = buildVideoRenderGraph(edlDisabled)
  assert.ok(graphEmpty.nodes.some(n => n.type === 'output-encoder'))
  assert.ok(!graphEmpty.nodes.some(n => n.id === 'src-c1'))

  tl = undoVideoTimeline(tl).project
  assert.equal(tl.tracks[0].clips[0].disabled, false)
  const edlEnabled = compileVideoTimeline(tl)
  const graphFull = buildVideoRenderGraph(edlEnabled, { assetPaths: { a1: '/tmp/a1.mp4' } })
  assert.ok(graphFull.nodes.some(n => n.id === 'src-c1'))
  assert.ok(graphFull.nodes.some(n => n.id === 'trans-c1'))
  assert.match(graphFull.graphHash, /^[a-f0-9]{16}$/)

  tl = removeVideoMarker(tl, 'm1')
  assert.equal(tl.markers.length, 0)
})

test('Real FFmpeg multi-track composite (2 video tracks + disabled clip + dip-to-black + audio + subtitles)', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-r85-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const srcMain = join(dir, 'main.mp4')
  const srcOverlay = join(dir, 'overlay.mp4')
  const srcAudio = join(dir, 'bgm.wav')
  const subPath = join(dir, 'subs.vtt')
  const outMp4 = join(dir, 'final-r85.mp4')

  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=#1e3a5f:s=160x90:r=8:d=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', srcMain])
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=#e0513a:s=80x46:r=8:d=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', srcOverlay])
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=44100:duration=2', srcAudio])
  await writeFile(subPath, 'WEBVTT\n\n00:00:00.000 --> 00:00:01.800\nR8.5 Multi-Track\n', 'utf8')

  let tl = createVideoTimeline({ fps: 8, durationSec: 2 })
  tl = addVideoTrack(tl, { id: 'v1', kind: 'video', name: 'Main' })
  tl = addVideoTrack(tl, { id: 'ov1', kind: 'overlay', name: 'Overlay' })
  tl = addVideoClip(tl, 'v1', {
    id: 'main-clip', assetId: 'main', startSec: 0, sourceInSec: 0, sourceOutSec: 2,
    transitionIn: { type: 'dip-to-black', durationSec: 0.25 },
  })
  tl = addVideoClip(tl, 'ov1', {
    id: 'pip-clip', assetId: 'overlay', startSec: 0.5, sourceInSec: 0, sourceOutSec: 1.0,
    transitionIn: { type: 'dissolve', durationSec: 0.25 },
    keyframes: [{ property: 'positionX', timeSec: 0, value: 12, interpolation: 'linear' }],
  })
  tl = addVideoClip(tl, 'ov1', {
    id: 'disabled-clip', assetId: 'overlay', startSec: 0, sourceInSec: 0, sourceOutSec: 0.5, disabled: true,
  })

  let audioProj = createAudioProject({ name: 'R8.5 Mix', sampleRate: 44100, channels: 2, durationSec: 2 })
  audioProj = addAudioTrack(audioProj, { id: 'music', name: 'BGM', role: 'music' })
  audioProj = addAudioClip(audioProj, 'music', { id: 'a1', source: srcAudio, startSec: 0, sourceIn: 0, sourceOut: 2 })

  const plan = compileVideoTimelineRender(tl, {
    assetPaths: { main: srcMain, overlay: srcOverlay },
    outputPath: outMp4,
    width: 160,
    height: 90,
  })
  assert.ok(plan.renderGraph.nodeCount >= 6)
  assert.ok(!plan.renderGraph.nodes.some(n => n.id === 'src-disabled-clip'))

  const res = await renderVideoTimeline(tl, {
    assetPaths: { main: srcMain, overlay: srcOverlay },
    audioProject: audioProj,
    subtitlePath: subPath,
    outputPath: outMp4,
    allowedRoots: [dir],
    width: 160,
    height: 90,
    preset: 'ultrafast',
  })
  assert.equal(res.ok, true)
  assert.equal(res.frameCount, 16)
  assert.equal(res.audio.included, true)
  assert.equal(res.subtitles.burnedIn, true)

  const probe = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,width,height,nb_read_frames', '-of', 'json', outMp4,
  ], { encoding: 'utf8' }))
  const v = probe.streams.find(s => s.codec_type === 'video')
  const a = probe.streams.find(s => s.codec_type === 'audio')
  assert.equal(Number(v.width), 160)
  assert.equal(Number(v.height), 90)
  assert.equal(Number(v.nb_read_frames), 16)
  assert.ok(a, 'muxed audio stream must be present')
})
