#!/usr/bin/env node
/**
 * Deterministic Playwright / Zero-Dep CDP + FFmpeg Stage Frame Capture Runner (`v3.0.58`).
 *
 * Usage:
 *   node scripts/capture-stage-frames.mjs --stage stage.html --plan plan.json \
 *     --out-dir ./capture-out --mp4 ./render.mp4 [--engine auto|playwright|cdp] \
 *     [--chrome /path/to/chrome] [--probe-only] [--dry-run]
 */

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  buildCaptureExecutionSpec,
  captureFramesViaCdp,
  resolveCaptureEngine,
} from '../dsh-creative-orchestrator/lib/frame-capture-runner.js'
import { buildRenderCapturePlan } from '../dsh-creative-orchestrator/lib/render-capture-plan.js'
import { synthesizeBeatAudioWav } from '../dsh-creative-orchestrator/lib/beat-audio-synth.js'

function parseArgs(argv) {
  const opts = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) continue
    const eq = a.indexOf('=')
    if (eq >= 0) {
      opts[a.slice(2, eq)] = a.slice(eq + 1)
    } else if (argv[i + 1] && !argv[i + 1].startsWith('--')) {
      opts[a.slice(2)] = argv[++i]
    } else {
      opts[a.slice(2)] = true
    }
  }
  return opts
}

async function tryLoadPlaywright() {
  for (const mod of ['playwright', 'playwright-core']) {
    try {
      const m = await import(mod)
      if (m && m.chromium) return { mod, chromium: m.chromium }
    } catch {
      // module not installed
    }
  }
  return null
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const dryRun = Boolean(opts['dry-run'] || opts.dryRun)
  const probeOnly = Boolean(opts['probe-only'] || opts.probeOnly)
  const engineRequested = String(opts.engine || 'auto').trim().toLowerCase()
  const withAudio = Boolean(opts['with-audio'] || opts.withAudio)
  const customAudio = (opts.audio && opts.audio !== true) ? resolve(String(opts.audio)) : null

  if (!opts.stage || opts.stage === true) {
    throw new Error('missing required option --stage <html-path>')
  }
  const stagePath = resolve(String(opts.stage))
  if (!existsSync(stagePath)) {
    throw new Error(`stage HTML not found: ${stagePath}`)
  }

  let plan
  if (opts.plan && opts.plan !== true) {
    const planPath = resolve(String(opts.plan))
    plan = JSON.parse(readFileSync(planPath, 'utf8'))
  } else {
    plan = buildRenderCapturePlan({
      durationSec: opts.duration !== undefined ? Number(opts.duration) : 8,
      fps: opts.fps !== undefined ? Number(opts.fps) : 30,
      width: opts.width !== undefined ? Number(opts.width) : 1280,
      height: opts.height !== undefined ? Number(opts.height) : 720,
      stageFile: stagePath,
    })
  }

  const outDirRaw = opts['out-dir'] || opts.outDir || './capture-out'
  if (customAudio && !existsSync(customAudio)) {
    throw new Error(`audio file not found: ${customAudio}`)
  }
  const plannedAudioPath = customAudio || (withAudio ? resolve(outDirRaw, 'audio-track.wav') : null)
  const spec = buildCaptureExecutionSpec(plan, {
    stagePath,
    outDir: outDirRaw,
    audioPath: plannedAudioPath,
    mp4Path: opts.mp4 || undefined,
    chromePath: opts.chrome || null,
    probeOnly,
  })

  const pw = await tryLoadPlaywright()
  const engineSelected = resolveCaptureEngine(engineRequested, {
    playwrightFound: Boolean(pw),
    chromeFound: spec.chromeFound,
  })
  const env = {
    engineRequested,
    engineSelected,
    playwrightFound: Boolean(pw),
    playwrightModule: pw ? pw.mod : null,
    chromeFound: spec.chromeFound,
    chromePath: spec.chromePath,
    ffmpegFound: spec.ffmpegFound,
    ffmpegPath: spec.ffmpegPath,
  }

  if (dryRun) {
    console.log(JSON.stringify({ ok: true, dryRun: true, env, spec }, null, 2))
    return
  }

  if (engineSelected === 'none') {
    console.error(JSON.stringify({
      ok: false,
      error: `No usable capture engine for --engine ${engineRequested}; refusing to fabricate frames or MP4.`,
      env,
      spec,
    }, null, 2))
    process.exit(2)
  }

  let capturedFiles = []
  if (engineSelected === 'cdp') {
    capturedFiles = await captureFramesViaCdp(spec, { probeOnly })
  } else {
    mkdirSync(spec.outDir, { recursive: true })
    const browser = await pw.chromium.launch({
      executablePath: spec.chromePath || undefined,
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    })
    try {
      const page = await browser.newPage({ viewport: { width: spec.width, height: spec.height } })
      await page.addInitScript(() => { window.__DSH_CAPTURE_MODE__ = true })
      await page.goto(spec.stageUrl, { waitUntil: 'load' })
      const timestamps = probeOnly
        ? spec.probeTimestamps
        : Array.from({ length: spec.totalFrames }, (_, i) => i / spec.fps)
      for (let i = 0; i < timestamps.length; i++) {
        const t = timestamps[i]
        await page.evaluate((time) => window.renderFrame(time), t)
        const file = `${spec.outDir}/frame_${String(i).padStart(5, '0')}.png`
        await page.screenshot({ path: file })
        capturedFiles.push(file)
      }
    } finally {
      await browser.close()
    }
  }

  let audioMeta = null
  if (!probeOnly && withAudio && !customAudio && spec.audioPath) {
    mkdirSync(spec.outDir, { recursive: true })
    const cutTimes = (Array.isArray(plan.cutFrames) && plan.cutFrames.length)
      ? plan.cutFrames.map((f) => Number(f) / spec.fps)
      : [Number((spec.durationSec / 3).toFixed(3)), Number(((spec.durationSec * 2) / 3).toFixed(3))]
    const dropTimes = [Number((spec.durationSec * 0.45).toFixed(3))]
    const synth = synthesizeBeatAudioWav({
      durationSec: spec.durationSec,
      bpm: Number(opts.bpm) || 128,
      cutTimes,
      dropTimes,
    })
    writeFileSync(spec.audioPath, synth.wavBuffer)
    audioMeta = {
      source: 'synthesized-wav',
      sampleRate: synth.sampleRate,
      channels: synth.channels,
      durationSec: synth.durationSec,
      peakDb: synth.peakDb,
      cutSfxCount: synth.cutSfxCount,
      dropCount: synth.dropCount,
      bytes: synth.wavBuffer.length,
    }
  } else if (!probeOnly && customAudio) {
    audioMeta = { source: 'external', path: customAudio }
  }

  let mp4Encoded = false
  if (!probeOnly) {
    if (!spec.ffmpegPath) {
      throw new Error('FFmpeg not found; frames captured but MP4 was not encoded.')
    }
    execFileSync(spec.ffmpegPath, spec.ffmpegArgs, { stdio: 'inherit' })
    mp4Encoded = true
  }

  console.log(JSON.stringify({
    ok: true,
    engine: engineSelected,
    probeOnly,
    capturedFrames: capturedFiles.length,
    mp4Encoded,
    hasAudio: Boolean(mp4Encoded && spec.audioPath),
    audio: audioMeta,
    mp4Path: mp4Encoded ? spec.mp4Path : null,
    env,
  }, null, 2))
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err?.message || String(err) }))
  process.exit(1)
})
