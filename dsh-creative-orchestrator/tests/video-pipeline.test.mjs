import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { renderVideoPipeline } from '../lib/video-pipeline.js'

const makeAdapter = () => ({
  id: 'test-video',
  capabilities: async () => ({ formats: ['video/mp4'], deterministic: true }),
  validate: async project => ({ ok: Number.isSafeInteger(project.durationFrames) && project.durationFrames > 0, errors: [] }),
  renderFrame: async () => ({}),
  renderSegment: async (segment, { outputPath }) => {
    const path = outputPath.replace(/\.render$/, '.mp4')
    await writeFile(path, `segment:${segment.startFrame}-${segment.endFrame}`)
    return { outputPath: path }
  },
})

function fakeProcessRunner() {
  return async (command, args) => {
    if (command === 'ffprobe-test') {
      const file = args.at(-1)
      const isFinal = /^\..+\.mp4\.\d+\./.test(basename(file))
      const payload = isFinal
        ? { format: { duration: '1.000000' }, streams: [{ codec_type: 'video', codec_name: 'h264', width: 160, height: 90, avg_frame_rate: '10/1', nb_read_frames: '10' }] }
        : { streams: [{ avg_frame_rate: '10/1', r_frame_rate: '10/1', nb_read_frames: '5', nb_frames: '5' }] }
      return { stdout: JSON.stringify(payload), stderr: '' }
    }
    if (command === 'ffmpeg-test') {
      await writeFile(args.at(-1), Buffer.from('mock-final-mp4'))
      return { stdout: '', stderr: '' }
    }
    throw new Error(`unexpected command ${command}`)
  }
}

test('video pipeline renders verified MP4 segments and finalizes one output', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-video-pipeline-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const dataRoot = join(root, 'data'), mediaRoot = join(root, 'media')
  await mkdir(dataRoot); await mkdir(mediaRoot)
  const outputPath = join(mediaRoot, 'final.mp4')
  const result = await renderVideoPipeline({
    adapter: makeAdapter(), project: { width: 160, height: 90 }, fps: 10, durationSec: 1,
    segmentFrames: 5, outputName: 'cut-01', outputPath, dataRoot, allowedRoots: [mediaRoot],
    ffmpegPath: 'ffmpeg-test', ffprobePath: 'ffprobe-test', processRunner: fakeProcessRunner(),
  })
  assert.equal(result.ok, true)
  assert.equal(result.render.completed, 2)
  assert.equal(result.finalized.frameCount, 10)
  assert.equal(result.finalized.audioMuxed, false)
  assert.equal(result.finalized.outputHash.length, 64)
  assert.equal((await stat(outputPath)).size > 0, true)
  const manifest = JSON.parse(await readFile(result.manifestPath, 'utf8'))
  assert.equal(manifest.finalOutput.outputHash, result.finalized.outputHash)
  assert.equal(manifest.segments.every(x => x.doneMarker?.verified), true)
})

test('video pipeline rejects non-video renderers before creating a job', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-video-pipeline-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await assert.rejects(renderVideoPipeline({
    adapter: { ...makeAdapter(), capabilities: async () => ({ formats: ['image/svg+xml'] }) },
    project: {}, fps: 30, durationSec: 1, outputName: 'bad', outputPath: join(root, 'out.mp4'),
    dataRoot: root, allowedRoots: [root],
  }), /does not produce video\/mp4/)
})

test('video pipeline refuses to silently overwrite a finished file', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-video-pipeline-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const dataRoot = join(root, 'data'), mediaRoot = join(root, 'media')
  await mkdir(dataRoot); await mkdir(mediaRoot)
  const outputPath = join(mediaRoot, 'exists.mp4')
  await writeFile(outputPath, 'keep-me')
  await assert.rejects(renderVideoPipeline({
    adapter: makeAdapter(), project: {}, fps: 10, durationSec: 1, segmentFrames: 10,
    outputName: 'overwrite-test', outputPath, dataRoot, allowedRoots: [mediaRoot],
    ffmpegPath: 'ffmpeg-test', ffprobePath: 'ffprobe-test', processRunner: fakeProcessRunner(),
  }), /output already exists/)
  assert.equal(await readFile(outputPath, 'utf8'), 'keep-me')
})

test('video pipeline resumes verified segments after a finalization failure without rerendering', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-video-pipeline-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const dataRoot = join(root, 'data'), mediaRoot = join(root, 'media')
  await mkdir(dataRoot); await mkdir(mediaRoot)
  let renderedSegments = 0
  const adapter = { ...makeAdapter(), renderSegment: async (...args) => { renderedSegments++; return makeAdapter().renderSegment(...args) } }
  let failFinalization = true
  const runner = async (command, args) => {
    if (command === 'ffprobe-test') return fakeProcessRunner()(command, args)
    if (command === 'ffmpeg-test' && failFinalization) { failFinalization = false; throw new Error('simulated mux failure') }
    return fakeProcessRunner()(command, args)
  }
  const input = { adapter, project: { width: 160, height: 90 }, fps: 10, durationSec: 1, segmentFrames: 5, outputName: 'resume-cut', outputPath: join(mediaRoot, 'resume.mp4'), dataRoot, allowedRoots: [mediaRoot], ffmpegPath: 'ffmpeg-test', ffprobePath: 'ffprobe-test', processRunner: runner }
  await assert.rejects(renderVideoPipeline(input), /simulated mux failure/)
  assert.equal(renderedSegments, 2)
  const resumed = await renderVideoPipeline(input)
  assert.equal(resumed.ok, true)
  assert.equal(resumed.render.resumed, true)
  assert.equal(renderedSegments, 2)
})
