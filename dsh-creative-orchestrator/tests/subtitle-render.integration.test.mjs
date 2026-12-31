import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'
import { runMediaProcess } from '../lib/media-toolkit.js'

async function frameDigest(file) {
  const result = await runMediaProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-ss', '1', '-i', file, '-frames:v', '1', '-f', 'md5', '-'], { timeoutMs: 30000 })
  return result.stdout.trim()
}

test('public subtitle burn-in tool renders WebVTT with libass, validates output and preserves source', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh subtitle burnin spaces-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const source = join(root, 'source clip.mp4')
  const captions = join(root, 'captions.vtt')
  const output = join(root, 'burned captions.mp4')
  await runMediaProcess('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi',
    '-i', 'color=c=0x202020:size=320x180:rate=24:duration=2',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', source,
  ], { timeoutMs: 30000 })
  await writeFile(captions, 'WEBVTT\n\n00:00:00.500 --> 00:00:01.700\n{\\an8}Burned subtitle proof\n')
  const app = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root, mediaRoots: [root] })
  await (async()=>{const {mkdir,writeFile}=await import('node:fs/promises');await mkdir(join(root,'thinking'),{recursive:true});await writeFile(join(root,'thinking','authorization-state.json'),JSON.stringify({version:1,generation:0,revoked:{},completed:{},issued:{},legacyAllowlist:['creative_render_execute','creative_video_render_pipeline','creative_subtitle_burnin_render'].map(toolName=>({toolName,reason:'R17 gated public tools test fixture',owner:'tests',expiresAt:Date.now()+86400000}))}))})();
  const render = app.tools.find(item => item.name === 'creative_subtitle_burnin_render')
  assert.ok(render, 'public render tool must be registered')
  const beforeDigest = await frameDigest(source)
  const receipt = await render.execute({
    inputPath: source, subtitlePath: captions, outputPath: output,
    style: { fontSize: 24, marginV: 12, outline: 1, primaryColour: '&H00FFFFFF' },
  })
  assert.equal(receipt.profile, 'mp4-h264-burned-subtitles')
  assert.equal(receipt.subtitleFormat, 'vtt')
  assert.equal(receipt.cueCount, 1)
  assert.equal(receipt.media.video.codec, 'h264')
  assert.ok(Math.abs(receipt.media.durationSec - 2) < 0.25)
  assert.match(receipt.sha256, /^[a-f0-9]{64}$/)
  assert.match(receipt.filterGraphHash, /^[a-f0-9]{64}$/)
  assert.equal(receipt.evidence, 'ffmpeg-libass-subtitle-burn-in+ffprobe-verification+sha256')
  const afterDigest = await frameDigest(output)
  assert.notEqual(afterDigest, beforeDigest, 'burned frame pixels must differ from the source frame')
  assert.ok((await stat(source)).size > 0)
  await assert.rejects(() => render.execute({ inputPath: source, subtitlePath: captions, outputPath: output }), /already exists/)
})

test('subtitle burn-in rejects out-of-range cues and paths outside mediaRoots before publishing', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh subtitle validation-'))
  const outside = await mkdtemp(join(tmpdir(), 'dsh subtitle outside-'))
  t.after(async () => { await rm(root, { recursive: true, force: true }); await rm(outside, { recursive: true, force: true }) })
  const source = join(root, 'source.mp4')
  const captions = join(root, 'late.srt')
  const outsideCaptions = join(outside, 'outside.srt')
  const output = join(root, 'should-not-exist.mp4')
  await runMediaProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=black:size=160x90:rate=24:duration=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', source], { timeoutMs: 30000 })
  await writeFile(captions, '1\n00:00:00,800 --> 00:00:02,000\nToo late\n')
  await writeFile(outsideCaptions, '1\n00:00:00,100 --> 00:00:00,500\nOutside\n')
  const app = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root, mediaRoots: [root] })
  await (async()=>{const {mkdir,writeFile}=await import('node:fs/promises');await mkdir(join(root,'thinking'),{recursive:true});await writeFile(join(root,'thinking','authorization-state.json'),JSON.stringify({version:1,generation:0,revoked:{},completed:{},issued:{},legacyAllowlist:['creative_render_execute','creative_video_render_pipeline','creative_subtitle_burnin_render'].map(toolName=>({toolName,reason:'R17 gated public tools test fixture',owner:'tests',expiresAt:Date.now()+86400000}))}))})();
  const render = app.tools.find(item => item.name === 'creative_subtitle_burnin_render')
  await assert.rejects(() => render.execute({ inputPath: source, subtitlePath: captions, outputPath: output }), /subtitle validation failed.*exceeds media duration/)
  await assert.rejects(() => render.execute({ inputPath: source, subtitlePath: outsideCaptions, outputPath: output }), /outside configured mediaRoots/)
  await assert.rejects(() => stat(output), { code: 'ENOENT' })
})

test('failed subtitle render preserves an existing output and releases its output lock', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-subtitle-failed-render-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const { createMediaToolkit } = await import('../lib/media-toolkit.js')
  const source = join(root, 'source.mp4')
  const captions = join(root, 'captions.srt')
  const output = join(root, 'existing.mp4')
  const previous = Buffer.from('previous-good-subtitle-output')
  await writeFile(source, 'synthetic-source')
  await writeFile(captions, '1\n00:00:00,100 --> 00:00:00,800\nSafe caption\n')
  await writeFile(output, previous)
  const probe = { streams: [{ codec_type: 'video', codec_name: 'h264', width: 160, height: 90, avg_frame_rate: '24/1' }], format: { duration: '1', size: '10' } }
  const toolkit = createMediaToolkit({ runProcess: async command => {
    if (command === 'ffprobe') return { stdout: JSON.stringify(probe), stderr: '', exitCode: 0 }
    throw new Error('synthetic subtitle render failure')
  } })
  await assert.rejects(() => toolkit.burnInSubtitles(source, captions, output, { allowedRoots: [root], overwrite: true }), /synthetic subtitle render failure/)
  assert.deepEqual(await (await import('node:fs/promises')).readFile(output), previous)
  const entries = await (await import('node:fs/promises')).readdir(root)
  assert.equal(entries.some(name => name.includes('.partial')), false)
  assert.equal(entries.some(name => name.endsWith('.dsh-subtitle-burnin.lock')), false)
})

test('subtitle render output lock serializes concurrent writers to the same target', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-subtitle-render-lock-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const { createMediaToolkit } = await import('../lib/media-toolkit.js')
  const source = join(root, 'source.mp4')
  const captions = join(root, 'captions.srt')
  const output = join(root, 'locked.mp4')
  await writeFile(source, 'synthetic-source')
  await writeFile(captions, '1\n00:00:00,100 --> 00:00:00,800\nSafe caption\n')
  const probe = { streams: [{ codec_type: 'video', codec_name: 'h264', width: 160, height: 90, avg_frame_rate: '24/1' }], format: { duration: '1', size: '10' } }
  let started
  let release
  const began = new Promise(resolve => { started = resolve })
  const gate = new Promise(resolve => { release = resolve })
  const toolkit = createMediaToolkit({ runProcess: async (command, args) => {
    if (command === 'ffprobe') return { stdout: JSON.stringify(probe), stderr: '', exitCode: 0 }
    started()
    await gate
    await writeFile(args.at(-1), 'rendered-subtitle-video')
    return { stdout: '', stderr: '', exitCode: 0 }
  } })
  const first = toolkit.burnInSubtitles(source, captions, output, { allowedRoots: [root] })
  await began
  await assert.rejects(() => toolkit.burnInSubtitles(source, captions, output, { allowedRoots: [root], overwrite: true }), /locked/)
  release()
  const receipt = await first
  assert.equal(receipt.profile, 'mp4-h264-burned-subtitles')
  assert.match(receipt.sha256, /^[a-f0-9]{64}$/)
  const entries = await (await import('node:fs/promises')).readdir(root)
  assert.equal(entries.some(name => name.endsWith('.dsh-subtitle-burnin.lock')), false)
})
