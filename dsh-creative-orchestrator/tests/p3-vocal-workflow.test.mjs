import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAudioProject, createAudioTrack, addAudioTrack, validateAudioProject } from '../lib/audio-edit-project.js'
import { buildDirectorPlan, buildDirectorProductionPacket } from '../lib/director.js'
import { AUDIO_TRACK_TYPES, checkVocalCapabilities, importVocalAsset, buildMvVocalPlan, measureMvThreeWayLoudness } from '../lib/vocal-workflow.js'

test('P3 Audio trackType supports vocal/music/dialogue/ambience/foley/sfx and stays backward-compatible', () => {
  assert.deepEqual(AUDIO_TRACK_TYPES, ['music', 'vocal', 'dialogue', 'ambience', 'foley', 'sfx'])
  let proj = createAudioProject({ name: 'MV Vocal Mix', durationSec: 10 })
  proj = addAudioTrack(proj, createAudioTrack({ id: 'bgm', name: 'BGM', trackType: 'music' }))
  proj = addAudioTrack(proj, createAudioTrack({ id: 'lead-vox', name: 'Lead Vocal', trackType: 'vocal' }))
  proj = addAudioTrack(proj, createAudioTrack({ id: 'legacy-track', name: 'Legacy No Type' }))
  const val = validateAudioProject(proj)
  assert.equal(val.ok, true)
  assert.throws(() => createAudioTrack({ id: 'bad', trackType: 'invalid-type' }), /trackType/)
})

test('P3 Vocal capabilities never masquerade TTS as singing synthesis, and none mode declares 无人声器乐版', () => {
  const caps = checkVocalCapabilities({ configuredProviders: { tts: { endpoint: 'http://127.0.0.1:9999' } } })
  assert.equal(caps.tts.status, 'available')
  assert.equal(caps.tts.canSubstituteForSinging, false)
  assert.equal(caps.singingSynthesis.status, 'capability-unavailable')

  const synthPlan = buildMvVocalPlan({ mode: 'synthesized', capabilities: caps })
  assert.equal(synthPlan.declarationComplete, false)
  assert.equal(synthPlan.hasVocals, false)

  const nonePlan = buildMvVocalPlan({ mode: 'none' })
  assert.equal(nonePlan.declarationComplete, true)
  assert.equal(nonePlan.hasVocals, false)
  assert.equal(nonePlan.label, '无人声器乐版')

  const dPlan = buildDirectorPlan({ topic: 'Instrumental MV', durationSec: 30, fps: 24 })
  const packet = buildDirectorProductionPacket(dPlan, [])
  assert.equal(packet.vocalPlan.label, '无人声器乐版')
})

test('P3 Vocal import + VTT lyrics offset alignment + independent 3-way LUFS/True Peak measurement', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-p3-vocal-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const musicWav = join(dir, 'music.wav')
  const vocalWav = join(dir, 'vocal.wav')
  const masterWav = join(dir, 'master.wav')
  const lyricsVtt = join(dir, 'lyrics.vtt')

  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=44100:duration=2', musicWav])
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=523.25:sample_rate=44100:duration=2', vocalWav])
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', musicWav, '-i', vocalWav, '-filter_complex', 'amix=inputs=2:normalize=0', masterWav])
  await writeFile(lyricsVtt, 'WEBVTT\n\n00:00:00.500 --> 00:00:01.500\nLine One\n', 'utf8')

  const imported = await importVocalAsset({
    vocalPath: vocalWav,
    lyricsPath: lyricsVtt,
    allowedRoots: [dir],
    projectDurationSec: 2,
    trackOffsetSec: 0.25,
  })
  assert.equal(imported.ok, true)
  assert.equal(imported.cueCount, 1)
  assert.equal(imported.lyricCues[0].startSec, 0.75)

  const vocalPlan = buildMvVocalPlan({ mode: 'imported', vocalAsset: imported.vocalAsset, lyricCues: imported.lyricCues })
  assert.equal(vocalPlan.declarationComplete, true)
  assert.equal(vocalPlan.hasVocals, true)

  const threeWay = await measureMvThreeWayLoudness({
    masterPath: masterWav,
    musicStemPath: musicWav,
    vocalStemPath: vocalWav,
    vocalPlan,
    allowedRoots: [dir],
  })
  assert.equal(threeWay.ok, true)
  assert.equal(threeWay.independentMeasurement, true)
  assert.ok(Number.isFinite(threeWay.master.measurement.integratedLufs))
  assert.ok(Number.isFinite(threeWay.music.measurement.integratedLufs))
  assert.ok(Number.isFinite(threeWay.vocal.measurement.integratedLufs))
})
