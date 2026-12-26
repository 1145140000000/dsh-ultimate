import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { finalizeVideo } from '../lib/ffmpeg-finalizer.js'
import { auditHtmlSceneLayout, evaluateShotDiversity } from '../lib/pre-render-audit.js'
import { compileSequenceTimeline, enforceShotDiversity } from '../lib/sequence-composer.js'
import { runProcess } from '../lib/process-supervisor.js'

test('ffmpeg-finalizer applies default two-pass EBU R128 loudnorm (-14 LUFS / -1.0 dBTP) to muxed audio', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-fin-loudnorm-'))
  t.after(() => rm(root, { recursive: true, force: true }))

  const seg = join(root, 'seg.mp4')
  const audio = join(root, 'hot.wav')
  const out = join(root, 'mastered.mp4')

  await runProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=navy:s=160x90:r=4:d=3.2', '-frames:v', '12', '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', seg], { timeoutMs: 30000 })
  await runProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=3.2', '-af', 'volume=0.95', '-c:a', 'pcm_s16le', audio], { timeoutMs: 30000 })

  const res = await finalizeVideo({ segments: [seg], audioPath: audio, outputPath: out, allowedRoots: [root] })
  assert.equal(res.ok, true)
  assert.equal(res.audioMuxed, true)
  assert.equal(res.loudness?.normalized, true)
  assert.equal(res.loudness?.targetI, -14)
  assert.equal(res.loudness?.targetTP, -1)

  const ebur = await runProcess('ffmpeg', ['-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { timeoutMs: 30000 })
  const log = `${ebur.stderr || ''}\n${ebur.stdout || ''}`
  const iMatches = [...log.matchAll(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g)]
  const iMatch = iMatches.at(-1)
  const tpMatch = log.match(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/)
  assert.ok(iMatch, 'ebur128 integrated loudness should be measurable')
  const measuredI = Number(iMatch[1])
  assert.ok(measuredI >= -16.5 && measuredI <= -12.0, `expected integrated loudness near -14 LUFS, got ${measuredI}`)
  if (tpMatch) {
    assert.ok(Number(tpMatch[1]) <= -0.5, `expected true peak <= -0.5 dBTP, got ${tpMatch[1]}`)
  }
})

test('Look Diversity Gate flags repetitive consecutive templates/dimensions and sequence-composer breaks streaks', () => {
  const repetitive = [
    { kind: 'kinetic-type', dimension: '2d', title: 'A' },
    { kind: 'kinetic-type', dimension: '2d', title: 'B' },
    { kind: 'split-grid', dimension: '2d', title: 'C' },
    { kind: 'os-window', dimension: '2d', title: 'D' },
  ]
  const div = evaluateShotDiversity(repetitive)
  assert.equal(div.ok, false)
  assert.ok(div.issues.some(i => i.code === 'look-diversity-repeat'))
  assert.ok(div.issues.some(i => i.code === 'monotonous-dimension-streak'))

  const audit = auditHtmlSceneLayout({
    html: '<script>window.renderFrame=()=>{};/* vignette */</script>',
    shots: repetitive,
  })
  assert.equal(audit.passed, false)
  assert.ok(audit.diversityScore < 100)

  const diversified = enforceShotDiversity(repetitive)
  assert.notEqual(diversified[0].kind, diversified[1].kind)
  assert.equal(evaluateShotDiversity(diversified).ok, true)

  const compiled = compileSequenceTimeline({ shots: repetitive, fps: 30 })
  assert.equal(evaluateShotDiversity(compiled.shots).ok, true)
})
