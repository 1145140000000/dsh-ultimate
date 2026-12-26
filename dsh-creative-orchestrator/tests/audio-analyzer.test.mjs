import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { analyzeAudio } from '../lib/audio-analyzer.js'
import { buildAudioMotionPlan, sampleAudioMotionPlan } from '../lib/audio-motion-director.js'

function makeClickWav({ durationSec = 12, bpm = 120, sampleRate = 44100, silence = false } = {}) {
  const samples = durationSec * sampleRate
  const data = Buffer.alloc(samples * 2)
  const period = 60 / bpm
  for (let beat = 0; !silence && beat < durationSec / period; beat++) {
    const start = Math.floor(beat * period * sampleRate)
    for (let j = 0; j < Math.floor(sampleRate * 0.012) && start + j < samples; j++) {
      const decay = Math.exp(-j / (sampleRate * 0.003))
      data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(Math.sin(2 * Math.PI * 110 * j / sampleRate) * decay * 26000))), (start + j) * 2)
    }
  }
  const header = Buffer.alloc(44)
  header.write('RIFF', 0); header.writeUInt32LE(36 + data.length, 4); header.write('WAVE', 8)
  header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22)
  header.writeUInt32LE(sampleRate, 24); header.writeUInt32LE(sampleRate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34)
  header.write('data', 36); header.writeUInt32LE(data.length, 40)
  return Buffer.concat([header, data])
}

test('audio analyzer estimates tempo from real decoded PCM and preserves evidence provenance', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-analysis-'))
  try {
    const audio = join(root, 'click-120.wav')
    await writeFile(audio, makeClickWav())
    const result = await analyzeAudio(audio, { allowedRoots: [root] })
    assert.equal(result.beatGrid.ok, true, JSON.stringify(result.analysis.tempo))
    assert.ok(Math.abs(result.analysis.tempo.bpm - 120) < 3, `expected ~120 BPM, got ${result.analysis.tempo.bpm}`)
    assert.equal(result.analysis.tempo.source, 'ffmpeg-mono-pcm-spectral-flux-inter-onset-interval-robust-mean')
    assert.ok(result.analysis.audioFeatures.length >= 10)
    assert.ok(result.analysis.waveform.pointCount >= 32)
    assert.ok(result.analysis.waveform.pointCount <= 2000)
    assert.ok(result.analysis.waveform.points.every(point => point.min <= point.max && point.rms >= 0 && point.rms <= 1))
    assert.ok(result.analysis.audioFeatures.every(x => Number.isFinite(x.rmsNorm) && x.rmsNorm >= 0 && x.rmsNorm <= 1))
    assert.equal(result.analysis.sectionClassification, 'unknown; semantic labels require reviewed evidence')
    assert.ok(result.analysis.tempo.confidence >= 0.12)
    assert.ok(result.beatGrid.beats.length >= 20)
    const compact = await analyzeAudio(audio, { allowedRoots: [root], waveformPoints: 64 })
    assert.ok(compact.analysis.waveform.pointCount <= 64)
    await assert.rejects(analyzeAudio(audio, { allowedRoots: [root], waveformPoints: 10001 }), /waveformPoints/)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('audio analyzer rejects files outside mediaRoots and overlong sources', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-bound-'))
  const outside = await mkdtemp(join(tmpdir(), 'dsh-audio-outside-'))
  try {
    const audio = join(outside, 'outside.wav')
    await writeFile(audio, makeClickWav({ durationSec: 12 }))
    await assert.rejects(analyzeAudio(audio, { allowedRoots: [root] }), /outside configured mediaRoots/)
    const allowed = join(root, 'allowed.wav')
    await writeFile(allowed, makeClickWav({ durationSec: 12 }))
    await assert.rejects(analyzeAudio(allowed, { allowedRoots: [root], maxDurationSec: 6 }), /exceeds configured limit/)
  } finally { await rm(root, { recursive: true, force: true }); await rm(outside, { recursive: true, force: true }) }
})

test('audio analyzer keeps silent/ambiguous material unknown instead of fabricating BPM', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-unknown-'))
  try {
    const audio = join(root, 'silence.wav')
    await writeFile(audio, makeClickWav({ silence: true }))
    const result = await analyzeAudio(audio, { allowedRoots: [root] })
    assert.equal(result.beatGrid.ok, false)
    assert.equal(result.beatGrid.status, 'unknown')
    assert.equal(result.analysis.tempo.ok, false)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('audio analyzer extracts band/brightness features and reports unlabelled structural candidates', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-structure-'))
  try {
    const sampleRate = 22050, durationSec = 16, total = sampleRate * durationSec
    const pcm = Buffer.alloc(total * 2)
    for (let i = 0; i < total; i++) {
      const t = i / sampleRate
      const local = t % 0.5
      const baseHz = t < 8 ? 110 : 1200
      const tone = Math.sin(2 * Math.PI * baseHz * t) * 0.16
      const click = local < 0.012 ? Math.sin(2 * Math.PI * 160 * local) * 0.65 * Math.exp(-local / 0.003) : 0
      const sample = Math.max(-1, Math.min(1, tone + click))
      pcm.writeInt16LE(Math.round(sample * 32767), i * 2)
    }
    const header = Buffer.alloc(44)
    header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.length, 4); header.write('WAVE', 8)
    header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22)
    header.writeUInt32LE(sampleRate, 24); header.writeUInt32LE(sampleRate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34)
    header.write('data', 36); header.writeUInt32LE(pcm.length, 40)
    const audio = join(root, 'two-sections.wav')
    await writeFile(audio, Buffer.concat([header, pcm]))
    const result = await analyzeAudio(audio, { allowedRoots: [root] })
    assert.ok(result.analysis.audioFeatures.length >= 14)
    const firstHalf = result.analysis.audioFeatures.filter(x => x.timeSec < 6)
    const secondHalf = result.analysis.audioFeatures.filter(x => x.timeSec > 10)
    assert.ok(firstHalf.reduce((sum, x) => sum + x.lowNorm, 0) / firstHalf.length > firstHalf.reduce((sum, x) => sum + x.midNorm, 0) / firstHalf.length)
    assert.ok(secondHalf.reduce((sum, x) => sum + x.midNorm, 0) / secondHalf.length > secondHalf.reduce((sum, x) => sum + x.lowNorm, 0) / secondHalf.length)
    assert.ok(result.analysis.structuralCandidates.length > 0)
    assert.ok(result.analysis.structuralCandidates.every(x => x.type === 'unknown' && x.semanticClassification === 'not-inferred'))
    assert.ok(result.analysis.tempo.ok)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('audio analyzer supports faster tempos with sub-window lag interpolation', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-fast-tempo-'))
  try {
    const audio = join(root, 'click-200.wav')
    await writeFile(audio, makeClickWav({ durationSec: 12, bpm: 200 }))
    const result = await analyzeAudio(audio, { allowedRoots: [root] })
    assert.equal(result.beatGrid.ok, true, JSON.stringify(result.analysis.tempo))
    assert.ok(Math.abs(result.analysis.tempo.bpm - 200) < 8, `expected ~200 BPM, got ${result.analysis.tempo.bpm}`)
    assert.deepEqual(result.analysis.tempo.searchRangeBpm, [30, 240])
  } finally { await rm(root, { recursive: true, force: true }) }
})


test('decoded PCM analysis feeds a deterministic global-time motion plan end to end', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-motion-e2e-'))
  try {
    const audio = join(root, 'click-120.wav')
    await writeFile(audio, makeClickWav({ durationSec: 12, bpm: 120 }))
    const analysis = await analyzeAudio(audio, { allowedRoots: [root] })
    const plan = buildAudioMotionPlan({ audioAnalysis: analysis, styleId: 'kinetic', fps: 30, durationFrames: 360 })
    assert.equal(plan.ok, true)
    assert.equal(plan.status, 'beat-and-feature-driven')
    assert.ok(plan.beatEvents.length >= 20)
    const beforeBoundary = sampleAudioMotionPlan(plan, 5.999)
    const atBoundary = sampleAudioMotionPlan(plan, 6)
    const afterBoundary = sampleAudioMotionPlan(plan, 6.001)
    assert.equal(beforeBoundary.ok && atBoundary.ok && afterBoundary.ok, true)
    assert.ok(Math.abs(afterBoundary.controls.drive - beforeBoundary.controls.drive) < 0.02)
    assert.equal(sampleAudioMotionPlan(plan, 6).controls.drive, atBoundary.controls.drive)
    assert.match(plan.source.analysisFingerprint, /^[a-f0-9]{64}$/)
    assert.match(plan.source.planFingerprint, /^[a-f0-9]{64}$/)
  } finally { await rm(root, { recursive: true, force: true }) }
})
