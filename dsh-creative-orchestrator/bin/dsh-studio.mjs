#!/usr/bin/env node
/**
 * DSH Studio CLI (`dsh-studio`) — Independent AI & Power-User CLI.
 *
 * Bypasses tool-schema overhead and supports:
 * - Real hardware encoder & external CLI probing (nvenc/vaapi/demucs/rife)
 * - One-shot micro-shot + graphic design planning
 * - Scene composition across all 3.0 engines (sequence, hybrid-3d, glsl, matter, sequential)
 * - Fast 2-second pre-render visual & motion-entropy audit
 * - Multi-process parallel Chromium segment rendering + FFmpeg concat
 */

import { cpus, homedir } from 'node:os'
import { execFile } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'
import { bootstrapMotionLibraries, listMotionLibraries } from '../lib/motion-libs.js'
import { buildMicroShotPlan } from '../lib/micro-shot-director.js'
import { buildGraphicDesignSpec } from '../lib/design-engineer.js'
import { buildSequenceTimelineHtml } from '../lib/sequence-composer.js'
import { composeHybrid3dPopoutHtml } from '../lib/hybrid-3d-compositor.js'
import { buildGlslShaderHtml, buildOsWindowTunnelHtml, buildSplitGridHtml } from '../lib/kinetic-primitives.js'
import { buildMatterDropHtml, buildRoughSketchHtml, buildAnimeMorphHtml } from '../lib/library-templates.js'
import { buildSequentialPhysicsTrailsHtml } from '../lib/sequential-renderer.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { createChromiumWebGLRendererAdapter } from '../lib/chromium-webgl-renderer.js'
import { runProcess } from '../lib/process-supervisor.js'
import { buildBeatCutEditPlan, executePostEdit } from '../lib/post-editor.js'
import { runStudioDoctor } from '../lib/studio-doctor.js'
import { buildColabSetupNotebook, buildMcpQuickConfig } from '../lib/remote-mcp-config.js'
import { buildAeEditTimelineScript, buildAeExtendScript, buildAeRenderCommand } from '../lib/ae-extendscript.js'
import { buildBlenderPythonScript } from '../lib/blender-renderer.js'
import { runFull3dProductionWorkflow } from '../lib/full-3d-workflow.js'
import { inspectBlenderPreviewFrame } from '../lib/blender-renderer.js'

const execFileAsync = promisify(execFile)

let activeCliRun = null

function recordCliRunSync(dataRoot, entry) {
  const root = resolve(String(dataRoot || join(homedir(), '.dsh', 'creative-orchestrator')))
  const file = join(root, 'cli-runs.json')
  try {
    if (!existsSync(root)) mkdirSync(root, { recursive: true })
    let list = []
    try { list = JSON.parse(readFileSync(file, 'utf8')) } catch {}
    if (!Array.isArray(list)) list = []
    const now = new Date().toISOString()
    const payload = { ...entry, pid: entry.pid ?? process.pid }
    const idx = list.findIndex(x => x && x.id === payload.id)
    if (idx >= 0) list[idx] = { ...list[idx], ...payload, updatedAt: now }
    else list.unshift({ ...payload, startedAt: now, updatedAt: now })
    writeFileSync(file, JSON.stringify(list.slice(0, 30), null, 2), 'utf8')
  } catch {}
}

function finalizeActiveCliRun(status, stage) {
  if (!activeCliRun) return
  const cur = activeCliRun
  activeCliRun = null
  recordCliRunSync(cur.dataRoot, { id: cur.id, status, stage, pid: process.pid })
}

process.on('SIGINT', () => { finalizeActiveCliRun('aborted', '[已中断 SIGINT]'); process.exit(130) })
process.on('SIGTERM', () => { finalizeActiveCliRun('aborted', '[已终止 SIGTERM]'); process.exit(143) })
process.on('uncaughtException', (err) => {
  finalizeActiveCliRun('failed', `[异常退出: ${String(err?.message || err).slice(0, 60)}]`)
  process.exit(1)
})
process.on('unhandledRejection', (reason) => {
  finalizeActiveCliRun('failed', `[异步异常: ${String(reason?.message || reason).slice(0, 60)}]`)
  process.exit(1)
})

async function recordCliRun(dataRoot, entry) {
  const root = resolve(String(dataRoot || join(homedir(), '.dsh', 'creative-orchestrator')))
  const file = join(root, 'cli-runs.json')
  const payload = { ...entry, pid: entry.pid ?? process.pid }
  if (payload.status === 'running' || payload.status === 'queued') {
    activeCliRun = { dataRoot: root, id: payload.id }
  } else if (activeCliRun && activeCliRun.id === payload.id) {
    activeCliRun = null
  }
  try {
    await mkdir(root, { recursive: true })
    let list = []
    try { list = JSON.parse(await readFile(file, 'utf8')) } catch {}
    if (!Array.isArray(list)) list = []
    const idx = list.findIndex(x => x && x.id === payload.id)
    if (idx >= 0) list[idx] = { ...list[idx], ...payload, updatedAt: new Date().toISOString() }
    else list.unshift({ ...payload, startedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
    await writeFile(file, JSON.stringify(list.slice(0, 30), null, 2), 'utf8')
  } catch {}
}

function parseArgs(argv) {
  const [cmd = 'help', ...rest] = argv
  const opts = {}
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i]
    if (!a.startsWith('--')) continue
    const eq = a.indexOf('=')
    if (eq >= 0) {
      opts[a.slice(2, eq)] = a.slice(eq + 1)
    } else if (rest[i + 1] && !rest[i + 1].startsWith('--')) {
      opts[a.slice(2)] = rest[++i]
    } else {
      opts[a.slice(2)] = true
    }
  }
  return { cmd, opts }
}

async function probeBinary(cmd, args = ['--version']) {
  try {
    const { stdout } = await execFileAsync(cmd, args, { timeout: 3000 })
    return { available: true, version: String(stdout || '').split('\n')[0].trim().slice(0, 80) }
  } catch {
    return { available: false, version: null }
  }
}

async function probeHardwareEncoders(ffmpegPath = 'ffmpeg') {
  const usable = []
  for (const enc of ['h264_nvenc', 'hevc_nvenc', 'h264_vaapi', 'h264_videotoolbox']) {
    try {
      await execFileAsync(ffmpegPath, ['-v', 'error', '-f', 'lavfi', '-i', 'color=black:s=64x64:d=0.04', '-c:v', enc, '-f', 'null', '-'], { timeout: 2500 })
      usable.push(enc)
    } catch {
      // Encoder not usable on this host hardware
    }
  }
  usable.push('libx264')
  return usable
}

async function cmdCapabilities() {
  const chromiumPath = resolveChromiumExecutable()
  const [ffmpeg, ffprobe, demucs, rife, encoders] = await Promise.all([
    probeBinary('ffmpeg', ['-version']),
    probeBinary('ffprobe', ['-version']),
    probeBinary('demucs', ['--help']),
    probeBinary('rife-ncnn-vulkan', ['-h']),
    probeHardwareEncoders('ffmpeg'),
  ])
  const libs = listMotionLibraries()
  return {
    ok: true,
    cli: 'dsh-studio',
    version: '3.0.0',
    cpuCores: cpus().length,
    chromium: { available: Boolean(chromiumPath), path: chromiumPath || null },
    ffmpeg,
    ffprobe,
    hardwareEncoders: encoders,
    externalTools: { demucs: demucs.available, rife: rife.available },
    motionLibraries: { installedCount: libs.installedCount, totalCount: libs.totalCount },
  }
}

function cmdPlan(opts) {
  const topic = String(opts.topic || 'FUTURE IS ALREADY HERE')
  const durationSec = Number(opts.duration) || 30
  const bpm = Number(opts.bpm) || 128
  const palette = String(opts.palette || 'klein-paper')
  return {
    ok: true,
    microShots: buildMicroShotPlan({ topic, durationSec, bpm, palette }),
    designSpec: buildGraphicDesignSpec({ topic, style: palette === 'klein-paper' ? 'apple-obsidian' : palette, durationSec, bpm }),
  }
}

async function cmdCompose(opts) {
  const mode = String(opts.mode || 'sequence')
  const width = Number(opts.width) || 1280
  const height = Number(opts.height) || 720
  const fps = Number(opts.fps) || 30
  const durationSec = Number(opts.duration) || 4
  const title = String(opts.title || 'FUTURE.EXE')
  const subtitle = String(opts.subtitle || 'DSH 3.0 STUDIO')
  const palette = String(opts.palette || 'klein-paper')

  let html
  if (mode === 'hybrid-3d') html = composeHybrid3dPopoutHtml({ width, height, fps, durationSec, title, subtitle })
  else if (mode === 'glsl') html = buildGlslShaderHtml({ preset: String(opts.preset || 'black-hole-accretion'), width, height, fps, durationSec, title, subtitle })
  else if (mode === 'os-tunnel') html = buildOsWindowTunnelHtml({ width, height, fps, durationSec, title, statusText: subtitle })
  else if (mode === 'split-grid') html = buildSplitGridHtml({ width, height, durationSec })
  else if (mode === 'matter') html = buildMatterDropHtml({ width, height, fps, durationSec, palette })
  else if (mode === 'rough') html = buildRoughSketchHtml({ title, width, height, durationSec, palette })
  else if (mode === 'anime') html = buildAnimeMorphHtml({ title, subtitle, width, height, durationSec, palette })
  else if (mode === 'sequential') html = buildSequentialPhysicsTrailsHtml({ width, height, fps, durationSec, title, subtitle, palette })
  else html = buildSequenceTimelineHtml({ width, height, fps, palette })

  if (opts.out) {
    const outPath = resolve(String(opts.out))
    await mkdir(dirname(outPath), { recursive: true })
    await writeFile(outPath, html, 'utf8')
    return { ok: true, mode, outPath, bytes: Buffer.byteLength(html) }
  }
  return { ok: true, mode, html }
}

async function cmdAudit(opts) {
  if (!opts.html) throw new Error('--html <path> is required')
  const html = await readFile(resolve(String(opts.html)), 'utf8')
  const res = auditHtmlSceneLayout({
    html,
    width: Number(opts.width) || 1280,
    height: Number(opts.height) || 720,
    durationSec: Number(opts.duration) || 4,
    fgHex: opts.fg ? String(opts.fg) : null,
    bgHex: opts.bg ? String(opts.bg) : null,
  })
  return res
}

async function muxAudioIfPresent(videoPath, audioPath, outPath) {
  if (!audioPath) return videoPath
  const absAudio = resolve(String(audioPath))
  const tempMux = outPath + '.muxing.mp4'
  const { rename, stat } = await import('node:fs/promises')
  try {
    await runProcess('ffmpeg', ['-y', '-i', videoPath, '-i', absAudio, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', tempMux], { timeoutMs: 120000 })
    const st = await stat(tempMux)
    if (!st.size) throw new Error('muxed output is empty')
    const probe = await runProcess('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', tempMux], { timeoutMs: 15000 })
    const streams = String(probe.stdout || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    if (!streams.includes('video') || !streams.includes('audio')) {
      throw new Error(`muxed output missing expected streams: [${streams.join(',')}]`)
    }
    await rename(tempMux, outPath)
    if (resolve(videoPath) !== resolve(outPath)) {
      await rm(videoPath, { force: true })
    }
    return outPath
  } catch (err) {
    await rm(tempMux, { force: true }).catch(() => {})
    throw new Error(`Audio muxing failed (original video preserved at ${videoPath}): ${err.message}`)
  }
}

async function cmdRender(opts) {
  if (!opts.html || !opts.out) throw new Error('--html <path> and --out <mp4> are required')
  const html = await readFile(resolve(String(opts.html)), 'utf8')
  const outPath = resolve(String(opts.out))
  const width = Number(opts.width) || 1280
  const height = Number(opts.height) || 720
  const fps = Number(opts.fps) || 30
  const durationSec = Number(opts.duration) || 4
  const totalFrames = Math.max(1, Math.round(durationSec * fps))
  const parallel = Math.max(1, Math.min(8, Number(opts.parallel) || 1))
  const chromiumPath = resolveChromiumExecutable()
  if (!chromiumPath) throw new Error('Chromium executable not found (set DSH_CHROMIUM_PATH)')

  const adapter = createChromiumWebGLRendererAdapter({ chromiumPath })
  const project = { width, height, fps, durationFrames: totalFrames, html }

  if (parallel === 1 || totalFrames < 16) {
    await mkdir(dirname(outPath), { recursive: true })
    const res = await adapter.renderSegment({ startFrame: 0, endFrame: totalFrames }, { project, fps, outputPath: outPath })
    if (opts.audio) await muxAudioIfPresent(outPath, opts.audio, outPath)
    return { ok: true, parallel: 1, outPath, totalFrames, hasAudio: Boolean(opts.audio), result: res }
  }

  // Multi-process parallel chunk render + FFmpeg concat
  const tmpDir = join(dirname(outPath), `.dsh-chunks-${Date.now()}`)
  await mkdir(tmpDir, { recursive: true })
  try {
    const chunkSize = Math.ceil(totalFrames / parallel)
    const tasks = []
    const chunkPaths = []
    for (let i = 0; i < parallel; i++) {
      const startFrame = i * chunkSize
      const endFrame = Math.min(totalFrames, startFrame + chunkSize)
      if (startFrame >= endFrame) break
      const cp = join(tmpDir, `chunk_${i}.mp4`)
      chunkPaths.push(cp)
      tasks.push(adapter.renderSegment({ startFrame, endFrame }, { project, fps, outputPath: cp }))
    }
    await Promise.all(tasks)
    const listFile = join(tmpDir, 'concat.txt')
    await writeFile(listFile, chunkPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'), 'utf8')
    await runProcess('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', outPath], { timeoutMs: 60000 })
    if (opts.audio) await muxAudioIfPresent(outPath, opts.audio, outPath)
    return { ok: true, parallel: chunkPaths.length, outPath, totalFrames, chunks: chunkPaths.length, hasAudio: Boolean(opts.audio) }
  } finally {
    await rm(tmpDir, { recursive: true, force: true })
  }
}

async function main() {
  const { cmd, opts } = parseArgs(process.argv.slice(2))
  let out
  if (cmd === 'doctor') out = await runStudioDoctor({ mediaRoots: opts.mediaRoots ? String(opts.mediaRoots).split(',').filter(Boolean) : [] })
  else if (cmd === 'capabilities') out = await cmdCapabilities()
  else if (cmd === 'bootstrap') {
    const ids = opts.libs ? String(opts.libs).split(',').map(s => s.trim()).filter(Boolean) : undefined
    out = await bootstrapMotionLibraries({ ids })
  } else if (cmd === 'quick-mv') {
    const runId = 'cli-' + Date.now()
    const dr = opts.dataRoot || join(homedir(), '.dsh', 'creative-orchestrator')
    await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[1/4 规划]', status: 'running', percent: 15, outPath: String(opts.out || 'quick-mv.mp4'), topic: String(opts.topic || '') })
    const htmlPath = resolve(String(opts.htmlOut || join(dirname(resolve(String(opts.out || 'quick-mv.mp4'))), 'quick-mv.html')))
    const plan = cmdPlan(opts)
    await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[2/4 合成]', status: 'running', percent: 40, outPath: String(opts.out || 'quick-mv.mp4'), topic: String(opts.topic || '') })
    const composed = await cmdCompose({ ...opts, mode: opts.mode || 'sequence', out: htmlPath })
    await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[3/4 审计]', status: 'running', percent: 60, outPath: String(opts.out || 'quick-mv.mp4'), topic: String(opts.topic || '') })
    const audit = await cmdAudit({ html: htmlPath, duration: opts.duration || 4 })
    await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[4/4 渲染]', status: 'running', percent: 75, outPath: String(opts.out || 'quick-mv.mp4'), topic: String(opts.topic || '') })
    if (!audit.passed) {
      await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[审计未通过]', status: 'failed', outPath: htmlPath, topic: String(opts.topic || '') })
      out = { ok: false, stage: 'audit', plan, composed, audit }
    } else if (opts.dryRun) {
      await recordCliRun(dr, { id: runId, status: 'completed-dryrun', outPath: htmlPath })
      out = { ok: true, dryRun: true, plan, composed, audit }
    } else {
      try {
        const rendered = await cmdRender({ ...opts, html: htmlPath, out: opts.out || 'quick-mv.mp4' })
        await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[完成]', status: 'completed', percent: 100, outPath: rendered.outPath })
        out = { ok: true, plan, composed, audit, rendered }
      } catch (err) {
        await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[渲染失败]', status: 'failed', outPath: String(opts.out || 'quick-mv.mp4'), topic: String(opts.topic || '') })
        throw err
      }
    }
  }
  else if (cmd === 'mcp-config') {
    if (opts.format === 'colab-notebook') {
      out = buildColabSetupNotebook({
        colabUrl: opts.colabUrl || 'http://127.0.0.1:8888',
        renderWorkers: opts.parallel || 4,
        includeBlender: opts.noBlender ? false : true,
      })
    } else {
      out = buildMcpQuickConfig({
        aeHost: opts.aeHost || '127.0.0.1',
        aePort: opts.aePort || 8765,
        blenderBin: opts.blenderBin || 'blender',
        colabUrl: opts.colabUrl || 'http://127.0.0.1:8888',
        renderWorkers: opts.parallel || 4,
      })
    }
  }
  else if (cmd === 'colab-notebook') {
    out = buildColabSetupNotebook({
      colabUrl: opts.colabUrl || 'http://127.0.0.1:8888',
      renderWorkers: opts.parallel || 4,
      includeBlender: opts.noBlender ? false : true,
    })
  }
  else if (cmd === 'ae-edit') {
    const clips = String(opts.clips || '').split(',').map(s => s.trim()).filter(Boolean).map(p => ({ path: p }))
    out = {
      ...buildAeEditTimelineScript({
        compName: opts.compName || 'DSH_Edited_Timeline',
        clips,
        audioPath: opts.audio || '',
        bpm: Number(opts.bpm) || 128,
        transition: opts.transition || 'whip-pan',
        speedRamp: opts.speedRamp || 'ae-whip',
        postFx: opts.postfx || opts.postFx || 'halation',
        width: Number(opts.width) || 1920,
        height: Number(opts.height) || 1080,
        fps: Number(opts.fps) || 30,
        outputPath: opts.out || 'DSH_Edited_Output.mp4',
      }),
      aerender: buildAeRenderCommand({ compName: opts.compName || 'DSH_Edited_Timeline', outputPath: opts.out || 'DSH_Edited_Output.mp4' }),
    }
  }
  else if (cmd === 'ae-script') {
    out = {
      ...buildAeExtendScript({
        compName: opts.compName || 'DSH_Master_Comp',
        width: opts.width || 1920,
        height: opts.height || 1080,
        fps: opts.fps || 30,
        durationSec: opts.duration || 6,
        title: opts.title || 'DSH AE + MCP',
        subtitle: opts.subtitle || 'Automated 3D Camera & Optical Post-FX',
        postFx: opts.postfx || opts.postFx || 'halation',
        outputPath: opts.out || 'DSH_Master_Render.mp4',
      }),
      aerender: buildAeRenderCommand({ compName: opts.compName || 'DSH_Master_Comp', outputPath: opts.out || 'DSH_Master_Render.mp4' }),
    }
  }
  else if (cmd === 'blender-script') {
    out = buildBlenderPythonScript({
      preset: opts.preset || 'chrome-orb-studio',
      title: opts.title || 'DSH BLENDER HERO',
      subtitle: opts.subtitle || '',
      cutoutImagePath: opts.cutout || '',
      engine: opts.engine || 'CYCLES',
      gpuDevice: opts.gpu || 'AUTO',
      width: opts.width || 1280,
      height: opts.height || 720,
      fps: opts.fps || 30,
      durationSec: opts.duration || 4,
    })
  }
  else if (cmd === 'workflow') {
    const outDir = resolve(String(opts.outDir || opts.out || './dsh-3d-workflow-out'))
    const localAssets = opts.assets ? String(opts.assets).split(',').map(s => s.trim()).filter(Boolean) : []
    const assetUrls = opts.urls ? String(opts.urls).split(',').map(s => s.trim()).filter(Boolean) : []
    out = await runFull3dProductionWorkflow({
      topic: String(opts.topic || 'DSH 3D SPATIAL PRODUCTION'),
      subtitle: String(opts.subtitle || 'Real Cutout -> 3D Camera Rig -> Optical Master'),
      outputDir: outDir,
      allowedRoots: [outDir, ...localAssets.map(p => dirname(resolve(p)))],
      assetUrls,
      localAssetPaths: localAssets,
      cutoutMode: String(opts.cutoutMode || 'rembg-u2net'),
      style: String(opts.style || 'apple-obsidian'),
      rigStyle: String(opts.rigStyle || 'corridor-bank'),
      stagingMode: String(opts.stagingMode || '3d-cutout-stage'),
      postFx: String(opts.postfx || opts.postFx || 'halation'),
      width: Number(opts.width) || 1280,
      height: Number(opts.height) || 720,
      fps: Number(opts.fps) || 30,
      durationSec: Number(opts.duration) || 6,
      bpm: Number(opts.bpm) || 128,
      beatsPerCut: Number(opts.beatsPerCut) || 4,
      remoteColabSecret: String(opts.secret || ''),
      importGlbPaths: opts.glbs ? String(opts.glbs).split(',').map(s => s.trim()).filter(Boolean) : [],
      hdriPath: String(opts.hdri || ''),
      fStop: Number(opts.fstop || opts.fStop) || 4.0,
      scultaOperations: opts.sculta ? String(opts.sculta).split('|').map(s => s.trim()).filter(Boolean) : [],
      transparentOverlayPaths: opts.overlays ? String(opts.overlays).split(',').map(s => s.trim()).filter(Boolean) : [],
    })
  }
  else if (cmd === 'inspect-frame') {
    const framePath = resolve(String(opts.frame || opts.input || ''))
    out = await inspectBlenderPreviewFrame({ framePath })
  }
  else if (cmd === 'plan') out = cmdPlan(opts)
  else if (cmd === 'compose') out = await cmdCompose(opts)
  else if (cmd === 'audit') out = await cmdAudit(opts)
  else if (cmd === 'render') { const runId='cli-'+Date.now(); const dr=opts.dataRoot||join(homedir(),'.dsh','creative-orchestrator'); await recordCliRun(dr,{id:runId,command:'render',status:'running',outPath:String(opts.out||'')}); try { out = await cmdRender(opts); await recordCliRun(dr,{id:runId,status:'completed',outPath:out.outPath}); } catch (err) { await recordCliRun(dr,{id:runId,status:'failed',stage:'[渲染失败]',outPath:String(opts.out||'')}); throw err } }
  else if (cmd === 'edit') {
    const clips = String(opts.clips || '').split(',').map(s => s.trim()).filter(Boolean).map(p => ({ path: resolve(p) }))
    const outPath = resolve(String(opts.out || 'edited.mp4'))
    const plan = buildBeatCutEditPlan({
      clips,
      bpm: Number(opts.bpm) || 128,
      transition: String(opts.transition || 'circleopen'),
      speedRamp: String(opts.speedRamp || 'ae-whip'),
      postFx: String(opts.postfx || opts.postFx || 'cyber-rgb'),
      width: Number(opts.width) || 1280,
      height: Number(opts.height) || 720,
      fps: Number(opts.fps) || 30,
    })
    if (!plan.ok || opts.dryRun) out = plan
    else out = await executePostEdit({ plan, outputPath: outPath, audioPath: opts.audio ? resolve(String(opts.audio)) : null, allowedRoots: [dirname(outPath), ...clips.map(c => dirname(c.path))] })
  }
  else {
    out = {
      ok: true,
      usage: 'dsh-studio <capabilities|bootstrap|plan|compose|audit|render|quick-mv|workflow|inspect-frame> [--flags]',
      examples: [
        'dsh-studio capabilities',
        'dsh-studio plan --topic "FUTURE" --duration 30 --bpm 128',
        'dsh-studio compose --mode sequence --out scene.html',
        'dsh-studio audit --html scene.html',
        'dsh-studio render --html scene.html --out out.mp4 --parallel 4',
      ],
    }
  }
  console.log(JSON.stringify(out, null, 2))
  if (out && out.passed === false) process.exit(2)
}

main().catch(err => {
  console.error(JSON.stringify({ ok: false, error: err?.message || String(err) }))
  process.exit(1)
})
