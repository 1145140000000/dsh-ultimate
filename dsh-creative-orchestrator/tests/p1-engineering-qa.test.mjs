import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { extractTransparentCutout } from '../lib/image-cutout.js'
import { createRemoteJobPacket, signRemotePacket, verifyRemotePacket, createRemoteJobTracker, verifyRemoteArtifact } from '../lib/remote-worker-protocol.js'
import { measureEncodedAudioMastering } from '../lib/audio-mastering-qa.js'

test('P1-2: image-cutout returns qualityScore, qualityVerdict (pass/warning/fail), and edge decontamination', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-cutout-qa-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const imgPath = join(dir, 'subject.png')
  execFileSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'color=c=#e2e8f0:s=240x180',
    '-vf', 'drawbox=x=60:y=30:w=120:h=120:color=#0f172a@1:t=fill',
    '-frames:v', '1', imgPath,
  ])

  const res = await extractTransparentCutout({
    imagePath: imgPath,
    mode: 'luma-key',
    allowedRoots: [dir],
    returnDataUri: false,
  })
  assert.equal(res.ok, true)
  assert.ok(typeof res.qualityScore === 'number' && res.qualityScore >= 75)
  assert.equal(res.qualityVerdict, 'pass')
  assert.ok(res.coverageRatio > 0.2 && res.coverageRatio < 0.8)
})

test('P1-5: remote-worker-protocol signs, verifies, tracks heartbeats, and validates output SHA-256', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-proto-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const packet = createRemoteJobPacket({ projectId: 'proj-1', manifestHash: 'abc123' })
  const secret = 'dsh-super-secret-key-2026'
  const signed = signRemotePacket(packet, secret)
  assert.equal(verifyRemotePacket(signed, secret).ok, true)
  assert.equal(verifyRemotePacket(signed, 'wrong-secret-000000').ok, false)

  const tracker = createRemoteJobTracker(packet)
  assert.equal(tracker.heartbeat({ nextState: 'rendering', progress: 50 }).state, 'rendering')
  assert.equal(tracker.heartbeat({ nextState: 'completed', progress: 100 }).progressPct, 100)

  const outFile = join(dir, 'out.mp4')
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=black:s=64x64:d=0.1', outFile])
  const expectedSha = createHash('sha256').update(await readFile(outFile)).digest('hex')
  const check = await verifyRemoteArtifact({ filePath: outFile, expectedSha256: expectedSha })
  assert.equal(check.ok, true)
})

test('P1-6: audio-mastering-qa measures real post-encode True Peak (dBTP) and Integrated Loudness (LUFS) via FFmpeg ebur128', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-audio-qa-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const aacPath = join(dir, 'master.m4a')
  execFileSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2',
    '-af', 'volume=3.0',
    '-c:a', 'aac', '-b:a', '192k', aacPath,
  ])

  const qa = await measureEncodedAudioMastering({ audioPath: aacPath })
  assert.equal(qa.ok, true)
  assert.ok(typeof qa.truePeakDbtp === 'number' && qa.truePeakDbtp <= -1.0)
  assert.ok(typeof qa.integratedLufs === 'number' && qa.integratedLufs > -22 && qa.integratedLufs < -10)
  assert.equal(qa.verdict, 'pass')
})
