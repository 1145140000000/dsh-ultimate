import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { buildGlslShaderHtml, detectKineticGlslPath, runKineticPrimitiveSmokeCdp } from '../lib/kinetic-primitives.js'
import { compileSequenceTimeline, renderOverlapContactSheet } from '../lib/sequence-composer.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { buildBeatGrid, issueAnalyzeEvidenceToken } from '../lib/audio-analysis.js'
import { analyzeAudio } from '../lib/audio-analyzer.js'
import { createAssetTokenRegistry, ASSET_TOKEN_ERRORS } from '../lib/asset-token-gate.js'
import { buildDirectorPlan } from '../lib/director.js'
import { composeVisualNarrativeHtml } from '../lib/visual-narrative-composer.js'
import { createBlenderRendererAdapter } from '../lib/blender-renderer.js'
import { registerAudioAndTimelineTools } from '../lib/registrars/audio-and-timeline-tools.js'

test('[1] kinetic smoke reports GLSL path and explicit reason when Chromium is missing', async () => {
  const html = buildGlslShaderHtml({ preset: 'black-hole-accretion', title: 'Smoke' })
  assert.ok(['webgl', 'webgl-with-2d-fallback', '2d-canvas', 'dom-css'].includes(detectKineticGlslPath(html)))
  const skipped = await runKineticPrimitiveSmokeCdp(html, { chromiumPath: '/nonexistent/chromium-bin', width: 640, height: 360 })
  assert.equal(skipped.ok, false)
  assert.equal(skipped.ran, false)
  assert.equal(skipped.status, 'skipped')
  assert.equal(skipped.reason, 'chromium-not-found')
  assert.equal(skipped.width, 640)
  assert.equal(skipped.height, 360)
  assert.ok(skipped.htmlLength > 100)
  // Also test real Chromium smoke probe (tolerates missing Chromium via skipped+reason)
  const live = await runKineticPrimitiveSmokeCdp(html, { width: 320, height: 180, cdpTimeoutMs: 10000, captureTimeoutMs: 10000 })
  assert.ok(['ok', 'failed', 'skipped'].includes(live.status))
  if (live.status === 'ok') {
    assert.equal(live.ran, true)
    assert.ok(live.screenshotBytes > 100)
    assert.equal(live.pixelValidated, true)
  } else {
    assert.ok(typeof live.reason === 'string' && live.reason.length > 0)
  }
})

test('[2] contact sheet wires into pre-render-audit evidence (real ffmpeg + missing-video reason)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p26-cs-'))
  try {
    const mp4 = join(dir, 'sample.mp4')
    execFileSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'lavfi', '-i', 'testsrc=duration=2:size=320x180:rate=30',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', mp4,
    ])
    const overlapCheckpoints = [{ overlapStartFrame: 15, transitionFrames: 6 }]
    const missing = auditHtmlSceneLayout({
      html: '<html><script>window.renderFrame=()=>{}</script></html>',
      overlapCheckpoints,
    })
    assert.equal(missing.evidence.overlapContactSheet.generated, false)
    assert.equal(missing.evidence.overlapContactSheet.reason, 'no-rendered-video')
    assert.ok(missing.unverifiedChecks.includes('overlap-contact-sheet'))

    const audited = auditHtmlSceneLayout({
      html: '<html><script>window.renderFrame=()=>{}</script></html>',
      overlapCheckpoints,
      renderedVideoPath: mp4,
    })
    assert.equal(audited.contactSheetEvidence.generated, true)
    assert.equal(audited.evidence.overlapContactSheet.ok, true)
    assert.ok(audited.evidence.overlapContactSheet.bytes > 200)
    assert.ok(existsSync(audited.evidence.overlapContactSheet.outputPath))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('[3] audio-analyzer -> buildBeatGrid real E2E HMAC binding rejects forged payloads', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p26-audio-'))
  try {
    // Generate an 8s 120 BPM click track WAV (16 impulses @ 0.5s) directly in PCM
    const wav = join(dir, 'click120.wav')
    const sr = 22050, dur = 8, n = sr * dur
    const pcm = Buffer.alloc(44 + n * 2)
    pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + n * 2, 4); pcm.write('WAVE', 8)
    pcm.write('fmt ', 12); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22)
    pcm.writeUInt32LE(sr, 24); pcm.writeUInt32LE(sr * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34)
    pcm.write('data', 36); pcm.writeUInt32LE(n * 2, 40)
    for (let i = 0; i < n; i++) {
      const tSec = i / sr, phase = tSec % 0.5
      const sample = phase < 0.03 ? Math.sin(2 * Math.PI * 900 * tSec) * Math.exp(-phase * 70) * 0.9 : 0
      pcm.writeInt16LE(Math.round(sample * 32767), 44 + i * 2)
    }
    writeFileSync(wav, pcm)
    const analyzed = await analyzeAudio(wav, { allowedRoots: [dir], maxDurationSec: 12 })
    assert.ok(analyzed.metadata?.durationSec > 3)
    assert.ok(analyzed.analysis?.tempo?.ok, 'tempo detection should succeed on 120 BPM click')
    assert.ok(String(analyzed.analyzeEvidence?.evidenceToken || '').startsWith('aev_hmac_'))
    assert.equal(analyzed.beatGrid.measured, true)
    assert.equal(analyzed.beatGrid.evidenceBound, true)
    assert.equal(analyzed.beatGrid.evidenceKind, 'runtime-ledger-hmac')

    // Pass REAL analyzeAudio output directly into buildBeatGrid
    const fromReal = buildBeatGrid({
      bpm: analyzed.analysis.tempo.bpm,
      durationSec: analyzed.metadata.durationSec,
      analyzeEvidence: analyzed,
    })
    assert.equal(fromReal.measured, true)
    assert.equal(fromReal.evidenceBound, true)
    assert.equal(fromReal.evidenceKind, 'runtime-ledger-hmac')

    // Reject fake trust-me object
    const fake1 = buildBeatGrid({ bpm: 120, durationSec: 4, analyzeEvidence: { bpm: 120, evidence: 'trust-me' } })
    assert.equal(fake1.measured, false)
    assert.equal(fake1.evidenceBound, false)
    assert.equal(fake1.status, 'user-supplied')

    // Reject forged real-shaped object WITHOUT valid HMAC token
    const fake2 = buildBeatGrid({
      bpm: 120,
      durationSec: 4,
      analyzeEvidence: { metadata: { durationSec: 4 }, analysis: { tempo: { bpm: 120, source: 'fake' } } },
    })
    assert.equal(fake2.measured, false)
    assert.equal(fake2.evidenceRejectedReason, 'missing-evidence-token')

    // Reject tampered HMAC token
    const fake3 = buildBeatGrid({
      bpm: analyzed.analysis.tempo.bpm,
      durationSec: analyzed.metadata.durationSec,
      analyzeEvidence: { ...analyzed, evidenceToken: 'aev_hmac_000000000000000000000000' },
    })
    assert.equal(fake3.measured, false)
    assert.equal(fake3.evidenceRejectedReason, 'token-not-in-runtime-ledger')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('[4] asset-token-gate verifyAll defaults to requireAtLeastOne=true', async () => {
  const reg = createAssetTokenRegistry()
  const res = await reg.verifyAll([])
  assert.equal(res.ok, false)
  assert.equal(res.error, ASSET_TOKEN_ERRORS.REQUIRED)
})

test('[5] uniform degradations[] present across director, visual-narrative, and sequence', () => {
  const plan = buildDirectorPlan({ topic: 'DegradTest', durationSec: 6, fps: 30, audioPlan: { mode: 'none' } })
  assert.ok(Array.isArray(plan.degradations))

  const seq = compileSequenceTimeline({
    directorShots: plan.shots,
    fps: 30,
  })
  assert.ok(Array.isArray(seq.degradations))
  assert.ok(seq.degradations.some(d => d.source === 'sequence' && d.code === 'MISSING_MEDIA_FULL_BLEED'))

  const vn = composeVisualNarrativeHtml(plan, {})
  assert.ok(Array.isArray(vn.degradations))
  assert.ok(vn.degradations.some(d => d.source === 'visual-narrative' && d.code === 'MISSING_MEDIA_FULL_BLEED'))
})

test('[6] extracted registrar lib/registrars/audio-and-timeline-tools.js preserves exact tool names', () => {
  const tools = registerAudioAndTimelineTools({
    makeTool: (name, description, props, required, handler) => ({ name, description, props, required, handler }),
    arr: { type: 'array' },
    str: { type: 'string' },
    obj: { type: 'object' },
    validateTimeline: () => ({ ok: true }),
    buildBeatGrid: () => ({ ok: true }),
    annotateAudioSections: () => ({ ok: true }),
  })
  assert.deepEqual(
    tools.map(t => t.name),
    ['creative_timeline_validate', 'creative_audio_beat_grid', 'creative_two_track_sync', 'creative_audio_sections_validate'],
  )
})

test('[7] blender-renderer exposes zscaleState on renderSegment return value', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p26-zscale-'))
  try {
    const outMp4 = join(dir, 'seg.mp4')
    const mockRunner = async (bin, args) => {
      if (args.includes('-filters')) return { stdout: 'Filters:\n .SC zscale V->V\n', stderr: '' }
      const outIdx = args.indexOf('-frames:v')
      if (outIdx !== -1) {
        const last = args[args.length - 1]
        if (String(last).endsWith('.mp4')) writeFileSync(last, Buffer.alloc(1024, 1))
      }
      return { stdout: '', stderr: '' }
    }
    const renderer = createBlenderRendererAdapter({
      blenderPath: 'blender',
      ffmpegPath: 'ffmpeg',
      processRunner: mockRunner,
    })
    const res = await renderer.renderSegment(
      { startFrame: 0, endFrame: 2, outputPath: outMp4 },
      {
        project: {
          outputFormat: 'OPEN_EXR',
          width: 320,
          height: 180,
          fps: 24,
          durationFrames: 2,
          sceneScript: 'import bpy\n',
        },
        outputPath: outMp4,
      },
    )
    assert.equal(res.zscaleState, 'supported')
    assert.equal(res.tonemapChain, 'zscale-hable-bt709')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
