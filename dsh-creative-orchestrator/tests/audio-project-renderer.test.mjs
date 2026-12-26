import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createAudioProject, createAudioTrack, addAudioTrack, createAudioClip, addAudioClip, addAudioBus, setAudioTrackRouting } from '../lib/audio-edit-project.js'
import { renderAudioProject } from '../lib/audio-project-renderer.js'

const exec = promisify(execFile)
let available = true
try { await exec('ffmpeg', ['-version']) } catch { available = false }

test('renders a real multi-clip crossfade project to WAV without modifying sources', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-render-'))
  try {
    const a = join(root, 'a.wav'), b = join(root, 'b.wav'), output = join(root, 'mix.wav')
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', '-c:a', 'pcm_s16le', a])
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=660:duration=2', '-c:a', 'pcm_s16le', b])
    let project = createAudioProject({ name: 'render smoke', durationSec: 4 })
    project = addAudioTrack(project, createAudioTrack({ id: 'music', name: 'Music' }))
    project = addAudioClip(project, 'music', createAudioClip({ id: 'a', source: a, sourceIn: 0, sourceOut: 2, at: 0, fadeOut: 0.5 }))
    project = addAudioClip(project, 'music', createAudioClip({ id: 'b', source: b, sourceIn: 0, sourceOut: 2, at: 1.5, fadeIn: 0.5 }))
    const result = await renderAudioProject(project, output, { allowedRoots: [root], limiter: true })
    assert.equal(result.ok, true)
    assert.equal(result.inputCount, 2)
    assert.ok(result.sizeBytes > 1000)
    const probe = await exec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', output])
    assert.ok(Math.abs(Number(probe.stdout.trim()) - 4.0) < 0.15, `render duration was ${probe.stdout.trim()} seconds (expected ${result.durationSec})`)
    assert.ok((await import('node:fs/promises')).stat(a))
    assert.ok((await import('node:fs/promises')).stat(b))
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('renderer refuses sources and destinations outside mediaRoots', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-guard-'))
  const outside = await mkdtemp(join(tmpdir(), 'dsh-audio-outside-'))
  try {
    const source = join(outside, 'external.wav')
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-c:a', 'pcm_s16le', source])
    let project = createAudioProject()
    project = addAudioTrack(project, createAudioTrack({ id: 't' }))
    project = addAudioClip(project, 't', createAudioClip({ id: 'c', source, sourceIn: 0, sourceOut: 1 }))
    await assert.rejects(renderAudioProject(project, join(root, 'out.wav'), { allowedRoots: [root] }), /outside configured mediaRoots/)
    await assert.rejects(renderAudioProject(project, join(outside, 'out.wav'), { allowedRoots: [root] }), /outside configured mediaRoots/)
  } finally { await rm(root, { recursive: true, force: true }); await rm(outside, { recursive: true, force: true }) }
})

test('renderer refuses symlink output targets', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-symlink-'))
  const outside = await mkdtemp(join(tmpdir(), 'dsh-audio-symlink-out-'))
  try {
    const source = join(root, 'source.wav'), target = join(outside, 'target.wav'), link = join(root, 'link.wav')
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-c:a', 'pcm_s16le', source])
    await writeFile(target, 'do-not-touch')
    await symlink(target, link)
    let project = createAudioProject()
    project = addAudioTrack(project, createAudioTrack({ id: 't' }))
    project = addAudioClip(project, 't', createAudioClip({ id: 'c', source, sourceIn: 0, sourceOut: 1 }))
    await assert.rejects(renderAudioProject(project, link, { allowedRoots: [root], overwrite: true }), /symlink/)
  } finally { await rm(root, { recursive: true, force: true }); await rm(outside, { recursive: true, force: true }) }
})

test('failed overwrite render preserves the previous successful output', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-atomic-'))
  try {
    const source = join(root, 'source.wav'), output = join(root, 'mix.wav')
    await writeFile(source, 'source-audio')
    await writeFile(output, 'previous-good-render')
    let project = createAudioProject()
    project = addAudioTrack(project, createAudioTrack({ id: 't' }))
    project = addAudioClip(project, 't', createAudioClip({ id: 'c', source, sourceIn: 0, sourceOut: 1 }))
    await assert.rejects(renderAudioProject(project, output, { allowedRoots: [root], overwrite: true, processRunner: async () => { throw new Error('simulated ffmpeg failure') } }), /simulated ffmpeg failure/)
    const { readFile, readdir } = await import('node:fs/promises')
    assert.equal(await readFile(output, 'utf8'), 'previous-good-render')
    assert.deepEqual((await readdir(root)).sort(), ['mix.wav', 'source.wav'])
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('no-overwrite render refuses a destination that already exists', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-noclobber-'))
  try {
    const source = join(root, 'source.wav'), output = join(root, 'mix.wav')
    await writeFile(source, 'source-audio')
    await writeFile(output, 'keep-me')
    let project = createAudioProject()
    project = addAudioTrack(project, createAudioTrack({ id: 't' }))
    project = addAudioClip(project, 't', createAudioClip({ id: 'c', source, sourceIn: 0, sourceOut: 1 }))
    await assert.rejects(renderAudioProject(project, output, { allowedRoots: [root], processRunner: async () => { throw new Error('must not run') } }), /already exists/)
    const { readFile } = await import('node:fs/promises')
    assert.equal(await readFile(output, 'utf8'), 'keep-me')
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('renders a selected muted track as a full-duration stem', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-stem-'))
  try {
    const source = join(root, 'source.wav'), output = join(root, 'stem.wav')
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-c:a', 'pcm_s16le', source])
    let project = createAudioProject({ durationSec: 5 })
    project = addAudioTrack(project, createAudioTrack({ id: 'music', mute: true }))
    project = addAudioClip(project, 'music', createAudioClip({ id: 'clip', source, sourceIn: 0, sourceOut: 1, at: 1 }))
    const { renderAudioTrack } = await import('../lib/audio-project-renderer.js')
    const result = await renderAudioTrack(project, 'music', output, { allowedRoots: [root] })
    assert.equal(result.stemTrackId, 'music')
    assert.equal(result.modifiedSources, false)
    const probe = await exec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', output])
    assert.ok(Math.abs(Number(probe.stdout.trim()) - 5) < 0.15)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('renders effect rack and track volume automation through FFmpeg', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-fx-'))
  try {
    const source = join(root, 'source.wav'), output = join(root, 'fx.wav')
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', '-c:a', 'pcm_s16le', source])
    let project = createAudioProject({ durationSec: 2 })
    project = addAudioTrack(project, createAudioTrack({ id: 'music' }))
    project = addAudioClip(project, 'music', createAudioClip({ id: 'clip', source, sourceIn: 0, sourceOut: 2 }))
    const { setAudioTrackEffects, setAudioTrackAutomation } = await import('../lib/audio-edit-project.js')
    project = setAudioTrackEffects(project, 'music', [{ type: 'highpass', frequency: 60 }, { type: 'equalizer', frequency: 1000, width: 1, gainDb: 2 }, { type: 'compressor' }])
    project = setAudioTrackAutomation(project, 'music', [{ timeSec: 0, valueDb: -3 }, { timeSec: 2, valueDb: -6 }])
    const result = await renderAudioProject(project, output, { allowedRoots: [root] })
    assert.equal(result.ok, true)
    assert.ok((await (await import('node:fs/promises')).stat(output)).size > 1000)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('renders a bounded preview selection with timeline offset removed', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-preview-'))
  try {
    const source = join(root, 'source.wav'), output = join(root, 'preview.wav')
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=5', '-c:a', 'pcm_s16le', source])
    let project = createAudioProject({ durationSec: 5 })
    project = addAudioTrack(project, createAudioTrack({ id: 'music' }))
    project = addAudioClip(project, 'music', createAudioClip({ id: 'clip', source, sourceIn: 0, sourceOut: 5, at: 0 }))
    const { renderAudioPreviewRange } = await import('../lib/audio-project-renderer.js')
    const result = await renderAudioPreviewRange(project, 1, 3, output, { allowedRoots: [root] })
    assert.equal(result.durationSec, 2)
    const probe = await exec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', output])
    assert.ok(Math.abs(Number(probe.stdout.trim()) - 2) < 0.15)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('all supported effect processors compile and render with real FFmpeg', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-effect-matrix-'))
  try {
    const source = join(root, 'source.wav')
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=1', '-c:a', 'pcm_s16le', source])
    const effectCases = [
      { type: 'highpass' }, { type: 'lowpass' }, { type: 'equalizer' }, { type: 'compressor' },
      { type: 'limiter' }, { type: 'reverb' }, { type: 'chorus' }, { type: 'delay' },
    ]
    const { setAudioTrackEffects } = await import('../lib/audio-edit-project.js')
    for (let i = 0; i < effectCases.length; i++) {
      let project = createAudioProject({ durationSec: 1 })
      project = addAudioTrack(project, createAudioTrack({ id: 'track' }))
      project = addAudioClip(project, 'track', createAudioClip({ id: 'clip', source, sourceIn: 0, sourceOut: 1 }))
      project = setAudioTrackEffects(project, 'track', [effectCases[i]])
      const output = join(root, `effect-${i}.wav`)
      const result = await renderAudioProject(project, output, { allowedRoots: [root] })
      assert.equal(result.ok, true, `${effectCases[i].type} should render`)
      assert.ok((await (await import('node:fs/promises')).stat(output)).size > 1000)
    }
  } finally { await rm(root, { recursive: true, force: true }) }
})


test('renders master bus processing after track summing', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-master-'))
  try {
    const source = join(root, 'source.wav'), output = join(root, 'master.wav')
    await exec('ffmpeg', ['-hide_banner','-loglevel','error','-f','lavfi','-i','sine=frequency=440:duration=2','-y',source])
    let project = createAudioProject({ durationSec: 2 })
    project = addAudioTrack(project, createAudioTrack({ id: 'music' }))
    project = addAudioClip(project, 'music', createAudioClip({ id: 'clip', source, sourceIn: 0, sourceOut: 2 }))
    const { setAudioMasterEffects } = await import('../lib/audio-edit-project.js')
    project = setAudioMasterEffects(project, [{ type: 'equalizer', frequency: 440, width: 1, gainDb: -6 }, { type: 'compressor' }])
    const result = await renderAudioProject(project, output, { allowedRoots: [root] })
    assert.equal(result.ok, true)
    assert.ok((await (await import('node:fs/promises')).stat(output)).size > 1000)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('renders clip-local volume automation in addition to track automation', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-clip-auto-'))
  try {
    const source = join(root, 'source.wav'), output = join(root, 'clip-auto.wav')
    await exec('ffmpeg', ['-hide_banner','-loglevel','error','-f','lavfi','-i','sine=frequency=330:duration=2','-y',source])
    let project = createAudioProject({ durationSec: 2 })
    project = addAudioTrack(project, createAudioTrack({ id: 'music' }))
    project = addAudioClip(project, 'music', createAudioClip({ id: 'clip', source, sourceIn: 0, sourceOut: 2, automation: [{ timeSec: 0, valueDb: 0 }, { timeSec: 2, valueDb: -18 }] }))
    const result = await renderAudioProject(project, output, { allowedRoots: [root] })
    assert.equal(result.ok, true)
    assert.ok((await (await import('node:fs/promises')).stat(output)).size > 1000)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('renders project with LUFS loudness normalization and reports mastering target', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-loudnorm-'))
  try {
    const source = join(root, 'source.wav'), output = join(root, 'normalized.wav')
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=8', '-filter:a', 'volume=0.08', '-c:a', 'pcm_s24le', '-y', source])
    let project = createAudioProject({ durationSec: 8 })
    project = addAudioTrack(project, createAudioTrack({ id: 'music' }))
    project = addAudioClip(project, 'music', createAudioClip({ id: 'clip', source, sourceIn: 0, sourceOut: 8 }))
    const result = await renderAudioProject(project, output, { allowedRoots: [root], loudnessNormalization: { integratedLufs: -20, truePeakDbtp: -2, loudnessRangeLu: 7 } })
    assert.equal(result.ok, true)
    assert.deepEqual(result.loudnessNormalization, { integratedLufs: -20, truePeakDbtp: -2, loudnessRangeLu: 7, mode: 'single-pass-dynamic' })
    const { measureAudioQuality } = await import('../lib/audio-quality.js')
    const measured = await measureAudioQuality(output, { allowedRoots: [root], targetIntegratedLufs: -20, targetTruePeakDbtp: -2, targetLraLu: 7 })
    assert.equal(measured.ok, true)
    assert.ok(Math.abs(measured.measurement.integratedLufs - (-20)) < 2.5, `integrated LUFS ${measured.measurement.integratedLufs} outside expected tolerance`)
    assert.ok(measured.measurement.truePeakDbtp <= -1.5, `true peak ${measured.measurement.truePeakDbtp} dBTP exceeds expected ceiling`)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('rejects unsafe LUFS mastering targets before starting FFmpeg', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-loudnorm-guard-'))
  try {
    const source = join(root, 'source.wav')
    await writeFile(source, 'source-audio')
    let project = createAudioProject()
    project = addAudioTrack(project, createAudioTrack({ id: 't' }))
    project = addAudioClip(project, 't', createAudioClip({ id: 'c', source, sourceIn: 0, sourceOut: 1 }))
    await assert.rejects(renderAudioProject(project, join(root, 'out.wav'), { allowedRoots: [root], loudnessNormalization: { integratedLufs: -60 } }), /integratedLufs/)
  } finally { await rm(root, { recursive: true, force: true }) }
})


test('renders direct bus routing and post-fader aux sends through real FFmpeg', { skip: !available && 'FFmpeg unavailable' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-bus-'))
  try {
    const source = join(root, 'source.wav'), output = join(root, 'bus-mix.wav')
    await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-c:a', 'pcm_s16le', source])
    let project = createAudioProject({ durationSec: 1 })
    project = addAudioTrack(project, createAudioTrack({ id: 'voice' }))
    project = addAudioClip(project, 'voice', createAudioClip({ id: 'voice-clip', source, sourceIn: 0, sourceOut: 1 }))
    project = addAudioBus(project, { id: 'dialogue', name: 'Dialogue Bus', gainDb: -1 })
    project = addAudioBus(project, { id: 'aux', name: 'Aux Return', gainDb: -3 })
    project = setAudioTrackRouting(project, 'voice', { outputBusId: 'dialogue', sends: [{ busId: 'aux', gainDb: -18 }] })
    const result = await renderAudioProject(project, output, { allowedRoots: [root] })
    assert.equal(result.ok, true)
    assert.equal(result.busCount, 2)
    assert.ok(result.sizeBytes > 1000)
    const probe = await exec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', output])
    assert.ok(Math.abs(Number(probe.stdout.trim()) - 1) < 0.15)
  } finally { await rm(root, { recursive: true, force: true }) }
})
