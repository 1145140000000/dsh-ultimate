import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { analyzeAudio } from '../lib/audio-analyzer.js'
import { buildBeatGrid } from '../lib/audio-analysis.js'
import { buildDirectorPlan } from '../lib/director.js'
import { compileSequenceTimeline, buildSequenceTimelineHtml } from '../lib/sequence-composer.js'
import { finalizeVideo } from '../lib/ffmpeg-finalizer.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { TRUST_LEVELS, isTrustedEvidence } from '../lib/evidence-trust.js'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'
import { createChromiumWebGLRendererAdapter } from '../lib/chromium-webgl-renderer.js'

const chromiumBin = process.env.DSH_CHROMIUM_TEST === '0' ? null : resolveChromiumExecutable()

test('E2E phase34 closed loop: synthetic WAV (labeled) + all 3 copy lines -> director -> sequence -> Chromium segment -> finalizeVideo auto .manifest.json -> swap & measured DOM overflow neg', { skip: chromiumBin ? false : 'chromium binary not found' }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-e2e-p34-'))
  try {
    // 1. Synthetic 8s 120 BPM click WAV (explicitly labeled synthetic)
    const audioSource = 'synthetic-click-track-wav'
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

    const copyLine1 = 'DSH-OPENING-COPY-P34'
    const copyLine2 = 'DSH-MID-TRANSITION-P34'
    const copyLine3 = 'DSH-CLOSING-FRAME-P34'
    const lyricCues = [
      { text: copyLine1, startSec: 0, durationSec: 2 },
      { text: copyLine2, startSec: 2, durationSec: 2 },
      { text: copyLine3, startSec: 4, durationSec: 2 },
    ]

    // 2. Analyze synthetic audio -> sealed beatGrid
    const analyzed = await analyzeAudio(wav, { allowedRoots: [dir], maxDurationSec: 12 })
    assert.ok(analyzed.analysis?.tempo?.ok)
    const grid = buildBeatGrid({
      bpm: analyzed.analysis.tempo.bpm,
      durationSec: analyzed.metadata.durationSec,
      analyzeEvidence: analyzed,
    })
    assert.equal(grid.measured, true)
    assert.equal(isTrustedEvidence(grid), true)

    // 3. Feed beatGrid + copy into director -> sequence -> HTML (assert ALL 3 copy lines!)
    const targetDur = 6
    const fps = 30
    const plan = buildDirectorPlan({
      topic: copyLine1,
      durationSec: targetDur,
      fps,
      lyricCues,
      audioPlan: { mode: 'procedural', bpm: grid.bpm, source: 'beat-grid' },
      audioAnalysis: analyzed,
    })
    const seq = compileSequenceTimeline({ directorShots: plan.shots, fps, durationSec: targetDur })
    assert.equal(seq.shotSource, 'director-shots')
    assert.equal(seq.totalFrames, targetDur * fps)
    const html = buildSequenceTimelineHtml({
      directorShots: plan.shots,
      lyricCues,
      fps,
      durationSec: targetDur,
      title: copyLine1,
    })
    assert.ok(html.includes(copyLine1), 'copyLine1 must be inside generated sequence HTML')
    assert.ok(html.includes(copyLine2), 'copyLine2 must be inside generated sequence HTML')
    assert.ok(html.includes(copyLine3), 'copyLine3 must be inside generated sequence HTML')

    // 4. Render real shot + transition-overlap frames via Chromium WebGL adapter
    const adapter = createChromiumWebGLRendererAdapter({ executablePath: chromiumBin })
    const project = { width: 320, height: 180, fps, durationFrames: targetDur * fps, html }
    const overlapTimes = (seq.overlapCheckpoints || []).slice(0, 4).map(c => Number((c.timeSec ?? (c.frame ?? 0) / fps).toFixed(2)))
    const sampleTimes = [...new Set([0.4, 1.8, 3.2, 4.8, ...overlapTimes])].filter(t => t >= 0 && t < targetDur).sort((a, b) => a - b)
    for (let i = 0; i < sampleTimes.length; i++) {
      const rendered = await adapter.renderFrame(sampleTimes[i], { project, fps })
      assert.ok(Buffer.isBuffer(rendered.data) && rendered.data.length > 1000)
      writeFileSync(join(dir, `frame-${String(i).padStart(2, '0')}.png`), rendered.data)
    }
    const segMp4 = join(dir, 'seg-000.mp4')
    const inRate = Math.max(0.5, sampleTimes.length / targetDur)
    execFileSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-framerate', String(inRate),
      '-i', join(dir, 'frame-%02d.png'),
      '-r', String(fps),
      '-t', String(targetDur),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', segMp4,
    ])
    assert.ok(statSync(segMp4).size > 2000)

    // 5. Finalize through production finalizeVideo pipeline -> auto-writes .manifest.json sidecar
    const finalMp4 = join(dir, 'sequence-6s.mp4')
    const finalized = await finalizeVideo({
      segments: [segMp4],
      outputPath: finalMp4,
      allowedRoots: [dir],
      sourceHtml: html,
      overwrite: true,
    })
    assert.equal(finalized.ok, true)
    assert.ok(finalized.binding?.manifestPath && existsSync(finalized.binding.manifestPath))

    // 6. Positive case: call audit WITHOUT passing hashes -> auto-loads pipeline sidecar .manifest.json
    const autoAudit = auditHtmlSceneLayout({
      html,
      durationSec: targetDur,
      overlapCheckpoints: seq.overlapCheckpoints,
      renderedVideoPath: finalMp4,
      evidence: { audioSource, lyricCueCount: lyricCues.length },
    })
    assert.equal(autoAudit.evidence.audioSource, 'synthetic-click-track-wav')
    assert.equal(autoAudit.evidence.htmlVideoBinding.bindingSource, 'sidecar-manifest')
    assert.equal(autoAudit.evidence.htmlVideoBinding.status, 'verified')
    assert.equal(autoAudit.evidence.overlapContactSheet.generated, true)
    assert.equal(autoAudit.evidence.overlapContactSheet.trustLevel, TRUST_LEVELS.RUNTIME_MEASURED)
    assert.equal(isTrustedEvidence(autoAudit.evidence.overlapContactSheet), true)

    // 7. Negative case A (TRUE MP4 SWAP): correct htmlHash + DIFFERENT MP4 -> MUST fail
    const decoyMp4 = join(dir, 'decoy.mp4')
    execFileSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'lavfi', '-i', `color=c=red:s=320x180:d=${targetDur}:r=${fps}`,
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', decoyMp4,
    ])
    const swappedAudit = auditHtmlSceneLayout({
      html,
      durationSec: targetDur,
      overlapCheckpoints: seq.overlapCheckpoints,
      renderedVideoPath: decoyMp4,
      expectedHtmlHash: finalized.binding.htmlSha256,
      expectedVideoSha256: finalized.binding.videoSha256,
    })
    assert.equal(swappedAudit.passed, false)
    assert.equal(swappedAudit.evidence.htmlVideoBinding.status, 'mismatch')
    assert.ok(swappedAudit.issues.some(i => i.code === 'VIDEO_SHA256_MISMATCH'))

    // 8. Negative case B (OVERFLOW): real Chromium-measured DOM boxes via getBoundingClientRect()
    const badHtml = '<!doctype html><html><body style="margin:0;background:#111"><div id="overflow-banner" style="position:absolute;left:-120px;top:10px;width:480px;height:80px;background:#e11;color:#fff;font-size:48px">OVERFLOW</div><script>window.renderFrame=()=>({ok:true})</script></body></html>'
    const badFrame = await adapter.renderFrame(0.5, {
      project: { width: 320, height: 180, fps: 10, durationFrames: 10, html: badHtml },
      fps: 10,
      includeDomBoxes: true,
    })
    assert.ok(Buffer.isBuffer(badFrame.data) && badFrame.data.length > 500)
    assert.ok(Array.isArray(badFrame.domBoxes) && badFrame.domBoxes.length > 0, 'domBoxes must be measured from real Chromium DOM')
    const bannerBox = badFrame.domBoxes.find(b => b.id === 'overflow-banner')
    assert.ok(bannerBox && bannerBox.x <= -100, `expected browser-measured x<=-100, got ${JSON.stringify(bannerBox)}`)

    const overflowAudit = auditHtmlSceneLayout({
      html: badHtml,
      width: 320,
      height: 180,
      durationSec: 1,
      checkpoints: [0],
      domBoxesByCheckpoint: { 0: badFrame.domBoxes },
    })
    assert.equal(overflowAudit.passed, false)
    assert.ok(overflowAudit.safeAreaOverflowCount > 0)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
