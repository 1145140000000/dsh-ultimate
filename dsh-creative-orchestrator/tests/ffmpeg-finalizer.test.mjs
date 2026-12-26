import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { finalizeVideo } from '../lib/ffmpeg-finalizer.js'
import { runProcess } from '../lib/process-supervisor.js'

test('finalizer confines inputs and output, probes the MP4, and hashes final bytes', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-finalize-')); t.after(() => rm(root, { recursive: true, force: true }))
  const a = join(root, 'a.mp4'), b = join(root, 'b.mp4'), out = join(root, 'final.mp4')
  await writeFile(a, 'segment-a'); await writeFile(b, 'segment-b')
  const calls = []
  let tempOutput = null
  const processRunner = async (command, args) => {
    calls.push({ command, args })
    if (command === 'ffmpeg-test') { tempOutput = args.at(-1); await writeFile(tempOutput, Buffer.alloc(4096, 7)); return { stdout: '', exitCode: 0 } }
    const frames = args.at(-1) === tempOutput ? '60' : '30'
    return { stdout: JSON.stringify({ format: { duration: '2.0' }, streams: [{ codec_type: 'video', codec_name: 'h264', width: 1280, height: 720, avg_frame_rate: '30/1', r_frame_rate: '30/1', nb_read_frames: frames }] }), exitCode: 0 }
  }
  const result = await finalizeVideo({ segments: [a, b], outputPath: out, allowedRoots: [root], ffmpegPath: 'ffmpeg-test', ffprobePath: 'ffprobe-test', processRunner })
  assert.equal(result.ok, true); assert.equal(result.segmentCount, 2); assert.equal(result.width, 1280)
  assert.match(result.outputHash, /^[a-f0-9]{64}$/); assert.equal((await readFile(out)).length, 4096)
  assert.ok(calls.find(x=>x.command==='ffmpeg-test').args.includes('-safe')); assert.ok(!calls[0].args.includes('shell'))
})

test('finalizer rejects media paths outside trusted roots', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-finalize-')); t.after(() => rm(root, { recursive: true, force: true }))
  const outside = await mkdtemp(join(tmpdir(), 'dsh-outside-')); t.after(() => rm(outside, { recursive: true, force: true }))
  const input = join(outside, 'clip.mp4'); await writeFile(input, 'x')
  await assert.rejects(finalizeVideo({ segments: [input], outputPath: join(root, 'out.mp4'), allowedRoots: [root], processRunner: async()=>({stdout:'{}'}) }), /outside allowed media roots/)
})


test('finalizer pads short audio and verifies a real muxed audio stream and exact video frame count', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-finalize-av-')); t.after(() => rm(root, { recursive: true, force: true }))
  const a = join(root, 'a.mp4'), b = join(root, 'b.mp4'), audio = join(root, 'short.wav'), output = join(root, 'final-av.mp4')
  const makeSegment = async (path, color) => runProcess('ffmpeg', ['-hide_banner','-loglevel','error','-y','-f','lavfi','-i',`color=c=${color}:s=160x90:r=4:d=0.5`,'-frames:v','2','-an','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p',path], { timeoutMs: 30000 })
  await makeSegment(a, 'red'); await makeSegment(b, 'blue')
  await runProcess('ffmpeg', ['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=0.5','-c:a','pcm_s16le',audio], { timeoutMs: 30000 })
  const result = await finalizeVideo({ segments: [a,b], outputPath: output, audioPath: audio, allowedRoots: [root] })
  assert.equal(result.ok, true)
  assert.equal(result.frameCount, 4)
  assert.equal(result.audioMuxed, true)
  assert.equal(result.audio.codec, 'aac')
  assert.equal(result.audio.sampleRate, 48000)
  assert.ok(Math.abs(result.durationSec - 1) < 0.15, `expected 1s output, got ${result.durationSec}`)
})

test('finalizer requires explicit overwrite permission for an existing destination', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-finalize-overwrite-')); t.after(() => rm(root, { recursive: true, force: true }))
  const input = join(root, 'segment.mp4'), output = join(root, 'final.mp4')
  await writeFile(input, 'segment'); await writeFile(output, 'keep-existing')
  await assert.rejects(finalizeVideo({ segments: [input], outputPath: output, allowedRoots: [root], processRunner: async () => ({ stdout: JSON.stringify({ streams: [{ avg_frame_rate: '30/1', r_frame_rate: '30/1', nb_read_frames: '1' }] }) }) }), /output already exists/)
  assert.equal(await readFile(output, 'utf8'), 'keep-existing')
})
