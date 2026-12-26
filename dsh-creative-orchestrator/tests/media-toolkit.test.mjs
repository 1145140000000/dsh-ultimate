import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, symlink, stat, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMediaToolkit } from '../lib/media-toolkit.js'

const probeVideo = {
  streams: [
    { index: 0, codec_type: 'video', codec_name: 'h264', width: 1920, height: 1080, avg_frame_rate: '30/1', nb_read_frames: '300', pix_fmt: 'yuv420p' },
    { index: 1, codec_type: 'audio', codec_name: 'aac', sample_rate: '48000', channels: 2, channel_layout: 'stereo' },
    { index: 2, codec_type: 'subtitle', codec_name: 'subrip', tags: { language: 'zh', title: '简体中文' } },
  ],
  format: { format_name: 'mov,mp4,m4a,3gp,3g2,mj2', duration: '10', size: '1234', bit_rate: '1234567' },
}
const probeAudio = {
  streams: [{ index: 0, codec_type: 'audio', codec_name: 'pcm_s24le', sample_rate: '48000', channels: 2, channel_layout: 'stereo' }],
  format: { format_name: 'wav', duration: '10', size: '2048' },
}

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-media-toolkit-'))
  const outside = await mkdtemp(join(tmpdir(), 'dsh-media-outside-'))
  await writeFile(join(root, 'clip.mp4'), 'video-fixture')
  await writeFile(join(outside, 'not-allowed.mp4'), 'outside-fixture')
  await writeFile(join(root, 'voice.wav'), 'audio-fixture')
  await writeFile(join(root, 'identity.cube'), 'TITLE \"Identity LUT\"\nLUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1\n')
  await mkdir(join(root, 'nested'))
  await writeFile(join(root, 'nested', 'duplicate.mp4'), 'video-fixture')
  t.after(async () => {
    const { rm } = await import('node:fs/promises')
    await rm(root, { recursive: true, force: true })
    await rm(outside, { recursive: true, force: true })
  })
  const calls = []
  const runProcess = async (command, args, options = {}) => {
    calls.push({ command, args, options })
    if (command === 'ffprobe') {
      const target = args.at(-1)
      const ext = target.toLowerCase().split('.').at(-1)
      let parsed = ['wav', 'flac', 'mp3'].includes(ext) ? probeAudio : structuredClone(probeVideo)
      if (target.includes('.trim.dsh-')) parsed.format.duration = '3'
      if (target.includes('.crop.dsh-')) { parsed.streams[0].width = 640; parsed.streams[0].height = 360 }
      return { stdout: JSON.stringify(parsed), stderr: '', exitCode: 0 }
    }
    if (command === 'ffmpeg' && args.some(arg => String(arg).includes('blackdetect='))) {
      return { stdout: '', stderr: '[blackdetect] black_start:0 black_end:0.500000 black_duration:0.500000\n[freezedetect] freeze_start:1.000000\n[freezedetect] freeze_duration:1.200000\n[freezedetect] freeze_end:2.200000\n', exitCode: 0 }
    }
    if (command === 'ffmpeg' && args.some(arg => String(arg).includes('silencedetect='))) {
      return { stdout: '', stderr: 'silence_start: 1.000\nsilence_end: 2.000 | silence_duration: 1.000\nsilence_start: 8.500\n', exitCode: 0 }
    }
    if (command === 'ffmpeg' && args.some(arg => String(arg).includes('select=\'gt(scene,'))) {
      return { stdout: '', stderr: 'pts_time:2.000\npts_time:2.100\npts_time:5.500\n', exitCode: 0 }
    }
    if (command === 'ffmpeg' && args.some(arg => String(arg).includes('print_format=json')) && args.at(-1) === '-') {
      return { stdout: '', stderr: 'some ffmpeg logs\n{\n"input_i": -20.0,\n"input_tp": -2.0,\n"input_lra": 5.0,\n"input_thresh": -30.0,\n"target_offset": 4.0\n}\n', exitCode: 0 }
    }
    const output = args.at(-1)
    if (output && output !== '-') await writeFile(output, `generated:${command}:${args.length}`)
    return { stdout: '', stderr: '', exitCode: 0 }
  }
  return { root, outside, calls, runProcess, toolkit: createMediaToolkit({ runProcess }) }
}

test('probe returns real stream metadata for video, audio and image containers', async t => {
  const f = await fixture(t)
  const result = await f.toolkit.probe(join(f.root, 'clip.mp4'), { allowedRoots: [f.root] })
  assert.equal(result.video.width, 1920)
  assert.equal(result.audio.sampleRate, 48000)
  assert.equal(result.durationSec, 10)
  await assert.rejects(() => f.toolkit.probe(join(f.outside, 'not-allowed.mp4'), { allowedRoots: [f.root] }), /outside configured mediaRoots/)
})

test('video integrity analysis returns black and freeze intervals with measurable ratios', async t => {
  const f = await fixture(t)
  const result = await f.toolkit.analyzeVideoIntegrity(join(f.root, 'clip.mp4'), { allowedRoots: [f.root] })
  assert.deepEqual(result.blackIntervals.map(item => [item.startSec, item.endSec]), [[0, 0.5]])
  assert.deepEqual(result.freezeIntervals.map(item => [item.startSec, item.endSec]), [[1, 2.2]])
  assert.equal(result.metrics.blackFrameRatio, 0.05)
  assert.ok(Math.abs(result.metrics.freezeFrameRatio - 0.12) < 1e-9)
  assert.match(result.evidence, /blackdetect\+freezedetect/)
  assert.match(result.disclaimer, /人工复核/)
  await assert.rejects(() => f.toolkit.analyzeVideoIntegrity(join(f.root, 'voice.wav'), { allowedRoots: [f.root] }), /requires a video stream/)
})

test('scene detection returns bounded cut candidates and half-open shot ranges', async t => {
  const f = await fixture(t)
  const result = await f.toolkit.detectScenes(join(f.root, 'clip.mp4'), { allowedRoots: [f.root], minIntervalSec: 0.5 })
  assert.deepEqual(result.cutCandidatesSec, [2, 5.5])
  assert.deepEqual(result.shots.map(item => [item.startSec, item.endSec]), [[0, 2], [2, 5.5], [5.5, 10]])
  assert.match(result.disclaimer, /候选/)
  await assert.rejects(() => f.toolkit.detectScenes(join(f.root, 'clip.mp4'), { allowedRoots: [f.root], threshold: 2 }), /threshold/)
})

test('contact sheet and frame extraction write verified outputs inside mediaRoots', async t => {
  const f = await fixture(t)
  const sheet = await f.toolkit.createContactSheet(join(f.root, 'clip.mp4'), join(f.root, 'sheet.jpg'), { allowedRoots: [f.root], columns: 4, rows: 3, intervalSec: 2 })
  assert.equal(sheet.columns, 4)
  assert.match(sheet.sha256, /^[a-f0-9]{64}$/)
  const frame = await f.toolkit.extractFrame(join(f.root, 'clip.mp4'), join(f.root, 'frame.png'), { allowedRoots: [f.root], atSec: 4.25 })
  assert.equal(frame.atSec, 4.25)
  await assert.rejects(() => f.toolkit.extractFrame(join(f.root, 'clip.mp4'), join(f.outside, 'escape.png'), { allowedRoots: [f.root] }), /outside configured mediaRoots/)
  await assert.rejects(() => f.toolkit.createContactSheet(join(f.root, 'clip.mp4'), join(f.root, 'sheet.jpg'), { allowedRoots: [f.root] }), /already exists/)
})

test('silence detection parses bounded intervals including trailing silence', async t => {
  const f = await fixture(t)
  const result = await f.toolkit.detectSilence(join(f.root, 'voice.wav'), { allowedRoots: [f.root] })
  assert.equal(result.count, 2)
  assert.deepEqual(result.intervals.map(item => [item.startSec, item.endSec]), [[1, 2], [8.5, 10]])
  assert.equal(result.totalSilenceSec, 2.5)
  assert.equal(result.silenceRatio, 0.25)
})

test('loudness normalization uses measured two-pass EBU R128 data and verifies output', async t => {
  const f = await fixture(t)
  const result = await f.toolkit.normalizeAudioLoudness(join(f.root, 'voice.wav'), join(f.root, 'master.wav'), { allowedRoots: [f.root] })
  assert.equal(result.passes, 2)
  assert.equal(result.measured.measured_I, -20)
  assert.equal(result.result.audio.codec, 'pcm_s24le')
  assert.equal(f.calls.filter(call => call.command === 'ffmpeg').length, 2)
  await assert.rejects(() => f.toolkit.normalizeAudioLoudness(join(f.root, 'voice.wav'), join(f.root, 'bad.wav'), { allowedRoots: [f.root], targetI: -60 }), /targetI/)
})

test('transcode validates encoder profiles and verifies final video stream', async t => {
  const f = await fixture(t)
  const result = await f.toolkit.transcodeVideo(join(f.root, 'clip.mp4'), join(f.root, 'encoded.mp4'), { allowedRoots: [f.root], profile: 'mp4-h264', crf: 19, maxWidth: 1280, maxHeight: 720 })
  assert.equal(result.profile, 'mp4-h264')
  assert.equal(result.media.video.codec, 'h264')
  const call = f.calls.find(item => item.command === 'ffmpeg')
  assert.equal(call.args.includes('-c:v'), true)
  assert.equal(call.options.shell, undefined)
  await assert.rejects(() => f.toolkit.transcodeVideo(join(f.root, 'clip.mp4'), join(f.root, 'bad.mp4'), { allowedRoots: [f.root], profile: 'unknown' }), /unsupported transcode profile/)
})

test('audio extraction verifies that output contains an audio stream', async t => {
  const f = await fixture(t)
  const result = await f.toolkit.extractAudio(join(f.root, 'clip.mp4'), join(f.root, 'extract.flac'), { allowedRoots: [f.root], format: 'flac' })
  assert.equal(result.media.audio.codec, 'pcm_s24le')
  assert.equal(result.format, 'flac')
  assert.match(result.sha256, /^[a-f0-9]{64}$/)
})

test('subtitle extraction chooses the requested stream and rejects missing tracks', async t => {
  const f = await fixture(t)
  const result = await f.toolkit.extractSubtitles(join(f.root, 'clip.mp4'), join(f.root, 'captions.srt'), { allowedRoots: [f.root] })
  assert.equal(result.streamIndex, 2)
  assert.equal(result.language, 'zh')
  await assert.rejects(() => f.toolkit.extractSubtitles(join(f.root, 'clip.mp4'), join(f.root, 'missing.srt'), { allowedRoots: [f.root], subtitleIndex: 8 }), /does not exist/)
})

test('library scan is bounded, skips symlinks and reports SHA-256 duplicates', async t => {
  const f = await fixture(t)
  await symlink(f.outside, join(f.root, 'linked-outside'))
  const result = await f.toolkit.scanLibrary(f.root, { allowedRoots: [f.root], hashFiles: true, maxFiles: 10, maxDepth: 2, concurrency: 2 })
  assert.equal(result.scanned, 3)
  assert.equal(result.ok, 3)
  assert.equal(result.duplicateGroups.length, 1)
  assert.equal(result.duplicateGroups[0].paths.length, 2)
  assert.equal(result.items.some(item => item.path.includes('linked-outside')), false)
  const limited = await f.toolkit.scanLibrary(f.root, { allowedRoots: [f.root], maxFiles: 1 })
  assert.equal(limited.scanned, 1)
  assert.equal(limited.limitReached, true)
})

test('media process runner uses no shell and enforces output and timeout bounds', async () => {
  const { runMediaProcess } = await import('../lib/media-toolkit.js')
  const ok = await runMediaProcess(process.execPath, ['-e', 'process.stdout.write("safe")'], { timeoutMs: 3000 })
  assert.equal(ok.stdout, 'safe')
  await assert.rejects(() => runMediaProcess(process.execPath, ['-e', 'process.stdout.write("12345")'], { timeoutMs: 3000, maxStdout: 4 }), /stdout exceeded/)
  await assert.rejects(() => runMediaProcess(process.execPath, ['-e', 'setTimeout(() => {}, 5000)'], { timeoutMs: 250 }), /timed out/)
})


test('LUT inspection and color-grade preview/render share one canonical graph and preserve source media', async t => {
  const f = await fixture(t)
  const lutPath = join(f.root, 'identity.cube')
  const lut = await f.toolkit.inspectLut(lutPath, { allowedRoots: [f.root] })
  assert.equal(lut.size, 2)
  assert.equal(lut.entries, 8)
  assert.match(lut.sha256, /^[a-f0-9]{64}$/)
  const grade = { exposureEV: 0.5, contrast: 1.1, saturation: 1.05, temperature: 12, curves: { master: [{ x: 0, y: 0 }, { x: 0.5, y: 0.46 }, { x: 1, y: 1 }] }, lut: { sha256: lut.sha256, size: lut.size } }
  const before = await readFile(join(f.root, 'clip.mp4'))
  const preview = await f.toolkit.previewVideoGrade(join(f.root, 'clip.mp4'), join(f.root, 'preview.png'), { allowedRoots: [f.root], grade, lutPath, atSec: 1 })
  const rendered = await f.toolkit.applyVideoGrade(join(f.root, 'clip.mp4'), join(f.root, 'graded.mp4'), { allowedRoots: [f.root], grade, lutPath })
  assert.equal(preview.filterGraphTemplate, rendered.filterGraphTemplate)
  assert.equal(preview.filterGraphHash, rendered.filterGraphHash)
  assert.equal(rendered.media.video.codec, 'h264')
  assert.match(rendered.sha256, /^[a-f0-9]{64}$/)
  assert.deepEqual(await readFile(join(f.root, 'clip.mp4')), before)
  await assert.rejects(() => f.toolkit.applyVideoGrade(join(f.root, 'clip.mp4'), join(f.root, 'missing-lut.mp4'), { allowedRoots: [f.root], grade }), /provide the verified lutPath/)
  await assert.rejects(() => f.toolkit.applyVideoGrade(join(f.root, 'clip.mp4'), join(f.root, 'mismatch.mp4'), { allowedRoots: [f.root], grade: { ...grade, lut: { sha256: 'b'.repeat(64), size: 2 } }, lutPath }), /SHA-256 does not match/)
  await assert.rejects(() => f.toolkit.applyVideoGrade(join(f.root, 'clip.mp4'), join(f.root, 'clip.mp4'), { allowedRoots: [f.root], grade: {} }), /must not replace the source/)
})

test('failed color-grade overwrite preserves the previous output and removes temporary files', async t => {
  const f = await fixture(t)
  const output = join(f.root, 'existing.mp4')
  const previous = Buffer.from('previous-good-output')
  await writeFile(output, previous)
  const failingToolkit = createMediaToolkit({ runProcess: async (command, args, options) => {
    if (command === 'ffmpeg' && args.includes('-vf')) throw new Error('synthetic color-grade failure')
    return f.runProcess(command, args, options)
  } })
  await assert.rejects(() => failingToolkit.applyVideoGrade(join(f.root, 'clip.mp4'), output, { allowedRoots: [f.root], grade: { exposureEV: 0.5 }, overwrite: true }), /synthetic color-grade failure/)
  assert.deepEqual(await readFile(output), previous)
  const leftovers = (await (await import('node:fs/promises')).readdir(f.root)).filter(name => name.includes('.dsh-') && name.includes('.partial'))
  assert.deepEqual(leftovers, [])
})

test('color-grade output lock serializes concurrent writers and releases after completion', async t => {
  const f = await fixture(t)
  const output = join(f.root, 'locked-output.mp4')
  let signalStarted
  let releaseRender
  const started = new Promise(resolve => { signalStarted = resolve })
  const gate = new Promise(resolve => { releaseRender = resolve })
  const delayedToolkit = createMediaToolkit({ runProcess: async (command, args, options) => {
    if (command === 'ffmpeg' && args.includes('-vf')) { signalStarted(); await gate }
    return f.runProcess(command, args, options)
  } })
  const first = delayedToolkit.applyVideoGrade(join(f.root, 'clip.mp4'), output, { allowedRoots: [f.root], grade: { exposureEV: 0.25 }, overwrite: true })
  await started
  await assert.rejects(() => delayedToolkit.applyVideoGrade(join(f.root, 'clip.mp4'), output, { allowedRoots: [f.root], grade: { exposureEV: -0.25 }, overwrite: true }), /locked by another or interrupted operation/)
  releaseRender()
  const result = await first
  assert.ok(result.sizeBytes > 0)
  const lockPath = `${output}.dsh-color-grade.lock`
  await assert.rejects(() => stat(lockPath), { code: 'ENOENT' })
  await writeFile(lockPath, JSON.stringify({ pid: 99999999, token: 'stale-lock', createdAt: new Date(0).toISOString() }))
  await assert.rejects(() => delayedToolkit.applyVideoGrade(join(f.root, 'clip.mp4'), output, { allowedRoots: [f.root], grade: {}, overwrite: true }), /locked by another or interrupted operation/)
  assert.equal(JSON.parse(await readFile(lockPath, 'utf8')).token, 'stale-lock')
  await rm(lockPath, { force: true })
})

test('LUT inspection rejects symlinks, out-of-root files and malformed cubes', async t => {
  const f = await fixture(t)
  await symlink(join(f.root, 'identity.cube'), join(f.root, 'lut-link.cube'))
  await assert.rejects(() => f.toolkit.inspectLut(join(f.root, 'lut-link.cube'), { allowedRoots: [f.root] }), /non-symlink/)
  await assert.rejects(() => f.toolkit.inspectLut(join(f.outside, 'outside.cube'), { allowedRoots: [f.root] }), /ENOENT|outside configured mediaRoots/)
  const bad = join(f.root, 'bad.cube')
  await writeFile(bad, 'LUT_3D_SIZE 2\n0 0 0\n')
  await assert.rejects(() => f.toolkit.inspectLut(bad, { allowedRoots: [f.root] }), /entry count mismatch/)
})

test('real FFmpeg integration performs media preflight, contact sheet, frame, mastering, transcode and extraction', async t => {
  const { runProcess } = await import('../lib/process-supervisor.js')
  const root = await mkdtemp(join(tmpdir(), 'dsh-media-toolkit-real-'))
  t.after(async () => {
    const { rm } = await import('node:fs/promises')
    await rm(root, { recursive: true, force: true })
  })
  const video = join(root, 'source.mp4')
  const audio = join(root, 'voice.wav')
  const subtitle = join(root, 'captions.srt')
  const subbed = join(root, 'subbed.mp4')
  const integrityVideo = join(root, 'integrity.mp4')
  await runProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=24:duration=2', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', video], { timeoutMs: 30000 })
  await runProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2', '-c:a', 'pcm_s24le', audio], { timeoutMs: 30000 })
  await runProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=black:size=320x180:rate=24:duration=0.5', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=24:duration=1', '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0,tpad=stop_mode=clone:stop_duration=1[v]', '-map', '[v]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', integrityVideo], { timeoutMs: 30000 })
  await writeFile(subtitle, '1\n00:00:00,000 --> 00:00:01,000\nHello\n')
  await runProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', video, '-i', subtitle, '-c', 'copy', '-c:s', 'mov_text', subbed], { timeoutMs: 30000 })
  const toolkit = createMediaToolkit()
  const opts = { allowedRoots: [root] }
  const probe = await toolkit.probe(video, opts)
  assert.equal(probe.video.codec, 'h264')
  assert.equal(probe.audio.codec, 'aac')
  const signal = await toolkit.analyzeVideoSignal(video, { ...opts, sampleFps: 2 })
  assert.ok(signal.sampleCount > 0)
  assert.ok(signal.metrics.meanLuma >= 0 && signal.metrics.meanLuma <= 255)
  assert.equal(signal.evidence, 'ffmpeg-signalstats-sampled-frames')
  const integrity = await toolkit.analyzeVideoIntegrity(integrityVideo, { ...opts, minBlackDurationSec: 0.15, minFreezeDurationSec: 0.6 })
  assert.ok(integrity.metrics.blackFrameRatio > 0.1, `expected black frames, got ${JSON.stringify(integrity.metrics)}`)
  assert.ok(integrity.metrics.freezeFrameRatio > 0.1, `expected freeze frames, got ${JSON.stringify(integrity.metrics)}`)
  assert.equal(integrity.freezeIntervals.at(-1)?.endInferredFromMediaDuration, true)
  const sheet = await toolkit.createContactSheet(video, join(root, 'sheet.jpg'), opts)
  assert.ok(sheet.sizeBytes > 0)
  const frame = await toolkit.extractFrame(video, join(root, 'frame.png'), { ...opts, atSec: 0.75 })
  assert.ok(frame.sizeBytes > 0)
  const normalized = await toolkit.normalizeAudioLoudness(audio, join(root, 'master.wav'), opts)
  assert.equal(normalized.passes, 2)
  const transcoded = await toolkit.transcodeVideo(video, join(root, 'proxy.mp4'), { ...opts, profile: 'mp4-h264', maxWidth: 160, maxHeight: 90 })
  assert.equal(transcoded.media.video.width, 160)
  const proxySet = await toolkit.createVideoProxySet(video, [{ id: 'review', preset: 'proxy-360', outputPath: join(root, 'proxy-set-360.mp4') }], opts)
  assert.equal(proxySet.outputs[0].media.video.width, 320)
  assert.equal(proxySet.outputs[0].audioPreserved, true)
  assert.match(proxySet.outputs[0].sha256, /^[a-f0-9]{64}$/)
  const trimmed = await toolkit.trimVideo(video, join(root, 'trimmed.mp4'), { ...opts, startSec:0.25, durationSec:0.75 })
  assert.ok(trimmed.media.durationSec <= 0.85 && trimmed.media.durationSec >= 0.7)
  const rotated = await toolkit.rotateVideo(video, join(root, 'rotated.mp4'), { ...opts, degrees:90 })
  assert.equal(rotated.media.video.width, 180)
  assert.equal(rotated.media.video.height, 320)
  const cropped = await toolkit.cropVideo(video, join(root, 'cropped.mp4'), { ...opts, x:0, y:0, width:160, height:90 })
  assert.equal(cropped.media.video.width, 160)
  const gif = await toolkit.createGif(video, join(root, 'preview.gif'), { ...opts, startSec:0, durationSec:0.5, fps:8, width:160 })
  assert.ok(gif.sizeBytes > 100)
  const still = await toolkit.extractFrame(video, join(root, 'still.png'), { ...opts, atSec:0.5 })
  const converted = await toolkit.convertImage(still.path, join(root, 'still.webp'), { ...opts, format:'webp', quality:85 })
  assert.ok(converted.sizeBytes > 0)
  const faded = await toolkit.fadeAudio(audio, join(root, 'faded.wav'), { ...opts, fadeInSec:0.2, fadeOutSec:0.2 })
  assert.equal(faded.media.audio.codec, 'pcm_s24le')
  const extracted = await toolkit.extractAudio(video, join(root, 'extracted.wav'), opts)
  assert.equal(extracted.media.audio.codec, 'pcm_s24le')
  const captions = await toolkit.extractSubtitles(subbed, join(root, 'extracted.srt'), opts)
  assert.equal(captions.sourceCodec, 'mov_text')
  const inventory = await toolkit.scanLibrary(root, { ...opts, maxFiles: 20, hashFiles: true })
  assert.equal(inventory.failed, 0)
  assert.ok(inventory.scanned >= 7)
})


test('real FFmpeg color-grade integration stages verified LUT paths and uses the same graph for preview and render', async t => {
  const { runProcess } = await import('../lib/process-supervisor.js')
  const root = await mkdtemp(join(tmpdir(), "dsh-color-grade-'quoted':"))
  t.after(async () => {
    const { rm } = await import('node:fs/promises')
    await rm(root, { recursive: true, force: true })
  })
  const source = join(root, 'source.mp4')
  const lutPath = join(root, "film's:look.cube")
  const previewPath = join(root, 'preview.png')
  const outputPath = join(root, 'graded.mp4')
  await runProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=24:duration=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', source], { timeoutMs: 30000 })
  await writeFile(lutPath, 'TITLE \"Identity LUT\"\nLUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1\n')
  const toolkit = createMediaToolkit()
  const lut = await toolkit.inspectLut(lutPath, { allowedRoots: [root] })
  const grade = { exposureEV: 0.4, contrast: 1.05, saturation: 1.1, temperature: 10, curves: { master: [{ x: 0, y: 0 }, { x: 0.5, y: 0.47 }, { x: 1, y: 1 }] }, lut: { sha256: lut.sha256, size: lut.size } }
  const preview = await toolkit.previewVideoGrade(source, previewPath, { allowedRoots: [root], grade, lutPath, atSec: 0.5 })
  const rendered = await toolkit.applyVideoGrade(source, outputPath, { allowedRoots: [root], grade, lutPath })
  assert.ok(preview.sizeBytes > 0)
  assert.equal(rendered.media.video.codec, 'h264')
  assert.equal(preview.filterGraphTemplate, rendered.filterGraphTemplate)
  assert.equal(preview.filterGraphHash, rendered.filterGraphHash)
  assert.equal(rendered.lut.sha256, lut.sha256)
  assert.match(rendered.sha256, /^[a-f0-9]{64}$/)
})

test('proxy set creates verified multi-resolution derivatives and preserves source media', async t => {
  const f = await fixture(t)
  const sourceBefore = await readFile(join(f.root, 'clip.mp4'), 'utf8')
  const result = await f.toolkit.createVideoProxySet(join(f.root, 'clip.mp4'), [
    { id: 'low', preset: 'proxy-360', outputPath: join(f.root, 'clip-360.mp4') },
    { id: 'mid', preset: 'proxy-720', outputPath: join(f.root, 'clip-720.mp4') },
  ], { allowedRoots: [f.root] })
  assert.equal(result.ok, true)
  assert.equal(result.count, 2)
  assert.equal(result.outputs[0].preset, 'proxy-360')
  assert.equal(result.outputs[0].audioPreserved, true)
  assert.match(result.outputs[0].sha256, /^[a-f0-9]{64}$/)
  assert.equal(await readFile(join(f.root, 'clip.mp4'), 'utf8'), sourceBefore)
})

test('proxy set rolls back its own outputs after a later variant fails', async t => {
  const f = await fixture(t)
  await writeFile(join(f.root, 'occupied.mp4'), 'keep-existing')
  await assert.rejects(() => f.toolkit.createVideoProxySet(join(f.root, 'clip.mp4'), [
    { id: 'first', preset: 'proxy-360', outputPath: join(f.root, 'created.mp4') },
    { id: 'second', preset: 'proxy-720', outputPath: join(f.root, 'occupied.mp4') },
  ], { allowedRoots: [f.root] }), /rolled back/)
  await assert.rejects(() => stat(join(f.root, 'created.mp4')), { code: 'ENOENT' })
  assert.equal(await readFile(join(f.root, 'occupied.mp4'), 'utf8'), 'keep-existing')
})

test('failed transcode keeps an existing destination intact and removes partial temporary output', async t => {
  const f = await fixture(t)
  const target = join(f.root, 'keep.mp4')
  await writeFile(target, 'previous-release')
  const failing = createMediaToolkit({ runProcess: async (command, args) => {
    if (command === 'ffprobe') return { stdout: JSON.stringify(probeVideo), stderr: '', exitCode: 0 }
    if (command === 'ffmpeg') {
      await writeFile(args.at(-1), 'partial-output')
      throw new Error('simulated encoder failure')
    }
    throw new Error('unexpected command')
  } })
  await assert.rejects(() => failing.transcodeVideo(join(f.root, 'clip.mp4'), target, { allowedRoots: [f.root], overwrite: true }), /simulated encoder failure/)
  assert.equal(await readFile(target, 'utf8'), 'previous-release')
  const files = await import('node:fs/promises').then(fs => fs.readdir(f.root))
  assert.equal(files.some(name => name.includes('.partial.mp4')), false)
})

test('extended video tools trim, rotate and crop with bounded geometry and atomic output', async t => {
  const f = await fixture(t)
  const trim = await f.toolkit.trimVideo(join(f.root, 'clip.mp4'), join(f.root, 'trim.mp4'), { allowedRoots:[f.root], startSec:2, durationSec:3 })
  assert.equal(trim.startSec, 2)
  assert.equal(trim.requestedDurationSec, 3)
  assert.match(trim.sha256, /^[a-f0-9]{64}$/)
  const rotate = await f.toolkit.rotateVideo(join(f.root, 'clip.mp4'), join(f.root, 'rotate.mp4'), { allowedRoots:[f.root], degrees:90 })
  assert.equal(rotate.degrees, 90)
  const crop = await f.toolkit.cropVideo(join(f.root, 'clip.mp4'), join(f.root, 'crop.mp4'), { allowedRoots:[f.root], x:10, y:20, width:640, height:360 })
  assert.deepEqual(crop.crop, {x:10,y:20,width:640,height:360})
  await assert.rejects(() => f.toolkit.rotateVideo(join(f.root,'clip.mp4'),join(f.root,'bad.mp4'),{allowedRoots:[f.root],degrees:45}), /90, 180, or 270/)
  await assert.rejects(() => f.toolkit.cropVideo(join(f.root,'clip.mp4'),join(f.root,'bad-crop.mp4'),{allowedRoots:[f.root],x:1800,y:0,width:640,height:360}), /exceeds source dimensions/)
})

test('GIF, image conversion and audio fade tools validate outputs and never replace sources', async t => {
  const f = await fixture(t)
  await writeFile(join(f.root,'still.png'),'image-fixture')
  const gif = await f.toolkit.createGif(join(f.root,'clip.mp4'),join(f.root,'loop.gif'),{allowedRoots:[f.root],startSec:1,durationSec:2,fps:10,width:320})
  assert.equal(gif.format,'gif')
  assert.match(gif.sha256,/^[a-f0-9]{64}$/)
  const image = await f.toolkit.convertImage(join(f.root,'still.png'),join(f.root,'converted.webp'),{allowedRoots:[f.root],format:'webp',quality:88})
  assert.equal(image.format,'webp')
  const fade = await f.toolkit.fadeAudio(join(f.root,'voice.wav'),join(f.root,'fade.wav'),{allowedRoots:[f.root],fadeInSec:1,fadeOutSec:2})
  assert.equal(fade.fadeInSec,1)
  assert.equal(fade.fadeOutSec,2)
  await assert.rejects(() => f.toolkit.fadeAudio(join(f.root,'voice.wav'),join(f.root,'no-fade.wav'),{allowedRoots:[f.root]}), /at least one fade/)
  await assert.rejects(() => f.toolkit.convertImage(join(f.root,'still.png'),join(f.root,'bad.gif'),{allowedRoots:[f.root],format:'gif'}), /format must be/)
})
