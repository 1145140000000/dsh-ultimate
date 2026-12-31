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
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'
import { upsertCliRun, upsertCliRunSync, resolveEffectiveSwitchState } from '../lib/cli-run-tracker.js'
import { loadStudioConfig } from '../lib/studio-config-store.js'
import { listShowcaseRecipes, buildScaffoldStageHtml, writeScaffoldStageFile } from '../lib/stage-scaffold.js'
import { assertValidMotionProfile } from '../lib/motion-choreographer.js'
import { sanitizeLayerBindings } from '../lib/secondary-fx-layer.js'
import { bootstrapMotionLibraries, listMotionLibraries } from '../lib/motion-libs.js'
import { buildMicroShotPlan } from '../lib/micro-shot-director.js'
import { buildGraphicDesignSpec } from '../lib/design-engineer.js'
import { buildSequenceTimelineHtml } from '../lib/sequence-composer.js'
import { composeHybrid3dPopoutHtml } from '../lib/hybrid-3d-compositor.js'
import { buildGlslShaderHtml, buildOsWindowTunnelHtml, buildSplitGridHtml } from '../lib/kinetic-primitives.js'
import { buildMatterDropHtml, buildRoughSketchHtml, buildAnimeMorphHtml } from '../lib/library-templates.js'
import { buildSequentialPhysicsTrailsHtml } from '../lib/sequential-renderer.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { evaluateAntiPptGate } from '../lib/anti-ppt-gate.js'
import { auditStageMotionTelemetry } from '../lib/stage-motion-telemetry.js'
import { buildRenderCapturePlan } from '../lib/render-capture-plan.js'
import { runReelPipeline, formatReelPipelineScorecard } from '../lib/reel-pipeline.js'
import { analyzeStagePace } from '../lib/pace-review.js'
import { buildTimedScriptRehearsal, buildRehearsalStageHtml, formatRehearsalSummary } from '../lib/timed-script-rehearsal.js'
import { verifyProductionManifest, probeMp4Specs } from '../lib/production-manifest.js'
import { recoverIncompleteJobs } from '../lib/reel-job-state-machine.js'
import { buildCaptureExecutionSpec } from '../lib/frame-capture-runner.js'
import { createChromiumWebGLRendererAdapter } from '../lib/chromium-webgl-renderer.js'
import { runProcess } from '../lib/process-supervisor.js'
import { buildBeatCutEditPlan, executePostEdit } from '../lib/post-editor.js'
import { runStudioDoctor } from '../lib/studio-doctor.js'
import { buildColabSetupNotebook, buildMcpQuickConfig } from '../lib/remote-mcp-config.js'
import { buildAeEditTimelineScript, buildAeExtendScript, buildAeRenderCommand } from '../lib/ae-extendscript.js'
import { buildBlenderPythonScript } from '../lib/blender-renderer.js'
import { runFull3dProductionWorkflow } from '../lib/full-3d-workflow.js'
import { inspectBlenderPreviewFrame } from '../lib/blender-renderer.js'
import { sanitizeObject } from '../lib/core/spec-engine.js'

const execFileAsync = promisify(execFile)

let activeCliRun = null

function getCliSwitchDefaults(dataRoot) {
  try {
    const cfg = loadStudioConfig(dataRoot)
    const sw = resolveEffectiveSwitchState(cfg)
    return {
      pid: process.pid,
      artTextHint: sw.artTextHint.enabled,
      colabRenderHint: sw.colabRenderHint.enabled,
      renderTarget: sw.renderTarget,
    }
  } catch {
    return { pid: process.pid, artTextHint: false, colabRenderHint: true, renderTarget: 'local' }
  }
}

function inspectStudioConfigFile(dataRoot) {
  const cfgPath = join(resolve(String(dataRoot || join(homedir(), '.dsh', 'creative-orchestrator'))), 'studio-config.json')
  if (!existsSync(cfgPath)) {
    return { exists: false, path: cfgPath, parseError: null, raw: null, endpointValid: false, endpointError: null }
  }
  let rawText
  try {
    rawText = readFileSync(cfgPath, 'utf8')
  } catch (err) {
    return { exists: true, path: cfgPath, parseError: err?.message || String(err), raw: null, endpointValid: false, endpointError: null }
  }
  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch (err) {
    return { exists: true, path: cfgPath, parseError: `invalid JSON: ${err?.message || err}`, raw: null, endpointValid: false, endpointError: null }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { exists: true, path: cfgPath, parseError: 'studio-config.json root must be a JSON object', raw: null, endpointValid: false, endpointError: null }
  }
  const rawEp = parsed.colab && typeof parsed.colab === 'object' ? parsed.colab.endpoint : undefined
  if (rawEp === undefined || rawEp === null || (typeof rawEp === 'string' && !rawEp.trim())) {
    return { exists: true, path: cfgPath, parseError: null, raw: parsed, endpointValid: false, endpointError: null }
  }
  if (typeof rawEp !== 'string' || rawEp.includes('\0') || /[\r\n]/.test(rawEp)) {
    return { exists: true, path: cfgPath, parseError: null, raw: parsed, endpointValid: false, endpointError: 'colab.endpoint contains invalid characters' }
  }
  try {
    const u = new URL(rawEp.trim())
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || !u.hostname) {
      return { exists: true, path: cfgPath, parseError: null, raw: parsed, endpointValid: false, endpointError: 'colab.endpoint must use http:// or https:// protocol' }
    }
    return { exists: true, path: cfgPath, parseError: null, raw: parsed, endpointValid: true, endpointError: null }
  } catch {
    return { exists: true, path: cfgPath, parseError: null, raw: parsed, endpointValid: false, endpointError: 'colab.endpoint is not a valid URL' }
  }
}

function resolveColabRoutingGate(dataRoot, rawTarget = '', allowLocalFallback = false) {
  const cfgFile = inspectStudioConfigFile(dataRoot)
  const cfg = loadStudioConfig(dataRoot)
  const sw = resolveEffectiveSwitchState(cfg)
  const target = (String(rawTarget || '').trim() || sw.renderTarget || 'local').toLowerCase()
  if (cfgFile.exists && cfgFile.parseError) {
    const blocked = target === 'local' && !allowLocalFallback
    return {
      cfg,
      cfgFile,
      sw,
      target,
      colabRequested: false,
      colabConfigured: false,
      blocked,
      fallbackUsed: Boolean(target === 'local' && allowLocalFallback),
      reason: blocked
        ? `studio-config.json 损坏（${cfgFile.parseError}），为防绕过 Colab 路由门禁已默认阻断本机渲染。请修复配置文件或显式添加 --allow-local-fallback。`
        : null,
    }
  }
  const colabRequested = Boolean(
    cfgFile.raw?.colab?.enabled === true ||
    cfgFile.raw?.rules?.colabRemoteDefault === true ||
    (!cfgFile.exists && (cfg?.colab?.enabled === true || cfg?.rules?.colabRemoteDefault === true))
  )
  const colabConfigured = cfgFile.exists ? cfgFile.endpointValid : Boolean(cfg?.colab?.endpoint)
  const endpointInvalid = Boolean(colabRequested && cfgFile.exists && cfgFile.endpointError)
  const blocked = Boolean((colabRequested && !colabConfigured) && target === 'local' && !allowLocalFallback)
  const fallbackUsed = Boolean((colabRequested && !colabConfigured) && target === 'local' && allowLocalFallback)
  let reason = null
  if (blocked) {
    reason = endpointInvalid
      ? `colab.endpoint 非法（${cfgFile.endpointError}），默认阻断本机渲染。请在 studio-config.json 中配置有效的 http:// 或 https:// URL，或显式添加 --allow-local-fallback。`
      : '已开启 Colab 默认远端路由，但未配置有效的 colab.endpoint，默认阻断本机渲染。请在 studio-config.json 中设置 colab.endpoint（http:// 或 https://），或在确认本机回退时显式添加 --allow-local-fallback。'
  }
  return {
    cfg,
    cfgFile,
    sw,
    target,
    colabRequested,
    colabConfigured,
    blocked,
    fallbackUsed,
    reason,
  }
}
function recordCliRunSync(dataRoot, entry) {
  try {
    upsertCliRunSync(dataRoot, entry, { defaults: getCliSwitchDefaults(dataRoot) })
  } catch (err) { if (process.env.DSH_DEBUG_CLI === '1') console.warn('[dsh-studio] recordCliRunSync failed:', err?.message || err) }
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
  const payload = { ...entry, pid: entry.pid ?? process.pid }
  if (payload.status === 'running' || payload.status === 'queued') {
    activeCliRun = { dataRoot: root, id: payload.id }
  } else if (activeCliRun && activeCliRun.id === payload.id) {
    activeCliRun = null
  }
  try {
    await upsertCliRun(root, payload, { defaults: getCliSwitchDefaults(root) })
  } catch (err) { if (process.env.DSH_DEBUG_CLI === '1') console.warn('[dsh-studio] recordCliRun failed:', err?.message || err) }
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
  return { cmd, opts: sanitizeObject(opts) }
}

function optStr(val, flagName, fallback = undefined, { required = false } = {}) {
  if (val === undefined || val === null) {
    if (required) throw new Error(`missing required option --${flagName}`)
    return fallback
  }
  if (val === true) throw new Error(`option --${flagName} requires a value`)
  const s = String(val)
  if (s.includes('\0')) throw new Error(`option --${flagName} must not contain null bytes`)
  if (required && !s.trim()) throw new Error(`option --${flagName} must not be empty`)
  return s
}

function optNum(val, flagName, fallback, { min = -Infinity, max = Infinity, integer = false } = {}) {
  if (val === undefined || val === null || val === '') return fallback
  if (val === true || String(val).trim() === '') throw new Error(`option --${flagName} requires a numeric value`)
  const n = Number(val)
  if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
    const kind = integer ? 'integer' : 'number'
    throw new Error(`invalid --${flagName}: ${val} (expected ${kind} in [${min}, ${max}])`)
  }
  return n
}

function optBool(val, flagName) {
  if (val === undefined || val === null || val === '') return undefined
  if (val === true || val === 'true' || val === '1') return true
  if (val === false || val === 'false' || val === '0') return false
  throw new Error(`invalid boolean for --${flagName}: ${val} (expected true|false|1|0)`)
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
  const topic = optStr(opts.topic, 'topic', 'FUTURE IS ALREADY HERE')
  const durationSec = optNum(opts.duration, 'duration', 30, { min: 0.1, max: 3600 })
  const bpm = optNum(opts.bpm, 'bpm', 128, { min: 20, max: 300 })
  const palette = optStr(opts.palette, 'palette', 'klein-paper')
  return {
    ok: true,
    microShots: buildMicroShotPlan({ topic, durationSec, bpm, palette }),
    designSpec: buildGraphicDesignSpec({ topic, style: palette === 'klein-paper' ? 'apple-obsidian' : palette, durationSec, bpm }),
  }
}

async function cmdCompose(opts) {
  const mode = optStr(opts.mode, 'mode', 'sequence')
  const width = optNum(opts.width, 'width', 1280, { min: 64, max: 7680, integer: true })
  const height = optNum(opts.height, 'height', 720, { min: 64, max: 4320, integer: true })
  const fps = optNum(opts.fps, 'fps', 30, { min: 1, max: 240 })
  const durationSec = optNum(opts.duration, 'duration', 4, { min: 0.1, max: 3600 })
  const title = optStr(opts.title, 'title', 'FUTURE.EXE')
  const subtitle = optStr(opts.subtitle, 'subtitle', 'DSH 3.0 STUDIO')
  const palette = optStr(opts.palette, 'palette', 'klein-paper')

  let html
  if (mode === 'hybrid-3d') html = composeHybrid3dPopoutHtml({ width, height, fps, durationSec, title, subtitle })
  else if (mode === 'glsl') html = buildGlslShaderHtml({ preset: optStr(opts.preset, 'preset', 'black-hole-accretion'), width, height, fps, durationSec, title, subtitle })
  else if (mode === 'os-tunnel') html = buildOsWindowTunnelHtml({ width, height, fps, durationSec, title, statusText: subtitle })
  else if (mode === 'split-grid') html = buildSplitGridHtml({ width, height, durationSec })
  else if (mode === 'matter') html = buildMatterDropHtml({ width, height, fps, durationSec, palette })
  else if (mode === 'rough') html = buildRoughSketchHtml({ title, width, height, durationSec, palette })
  else if (mode === 'anime') html = buildAnimeMorphHtml({ title, subtitle, width, height, durationSec, palette })
  else if (mode === 'sequential') html = buildSequentialPhysicsTrailsHtml({ width, height, fps, durationSec, title, subtitle, palette })
  else html = buildSequenceTimelineHtml({ width, height, fps, palette })

  if (opts.out !== undefined) {
    const outPath = resolve(optStr(opts.out, 'out', '', { required: true }))
    await mkdir(dirname(outPath), { recursive: true })
    await writeFile(outPath, html, 'utf8')
    return { ok: true, mode, outPath, bytes: Buffer.byteLength(html) }
  }
  return { ok: true, mode, html }
}

async function cmdAudit(opts) {
  const htmlPath = resolve(optStr(opts.html, 'html', '', { required: true }))
  const html = await readFile(htmlPath, 'utf8')
  const res = auditHtmlSceneLayout({
    html,
    width: optNum(opts.width, 'width', 1280, { min: 64, max: 7680, integer: true }),
    height: optNum(opts.height, 'height', 720, { min: 64, max: 4320, integer: true }),
    durationSec: optNum(opts.duration, 'duration', 4, { min: 0.1, max: 3600 }),
    fgHex: opts.fg !== undefined ? optStr(opts.fg, 'fg', null) : null,
    bgHex: opts.bg !== undefined ? optStr(opts.bg, 'bg', null) : null,
  })
  return res
}

async function cmdAuditReel(opts) {
  const dr = optStr(opts.dataRoot, 'dataRoot', join(homedir(), '.dsh', 'creative-orchestrator'))
  const cfg = loadStudioConfig(dr)
  const sw = resolveEffectiveSwitchState(cfg)
  const strict = optBool(opts.strict, 'strict') === true

  let baseSpec = {}
  if (opts.spec !== undefined) {
    const specPath = resolve(optStr(opts.spec, 'spec', '', { required: true }))
    const rawText = await readFile(specPath, 'utf8')
    let parsed
    try {
      parsed = JSON.parse(rawText)
    } catch (err) {
      throw new Error(`invalid JSON in --spec ${specPath}: ${err?.message || err}`)
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('--spec JSON must be an object')
    }
    baseSpec = parsed
  }

  const parseCsvFlag = (v, flagName) => {
    if (v === undefined || v === null || v === '') return undefined
    return optStr(v, flagName, '').split(',').map(s => s.trim()).filter(Boolean)
  }

  const rawDur = opts.duration !== undefined ? opts.duration : opts.durationSec
  const rawRealAssets = opts.realAssets !== undefined ? opts.realAssets : opts.realAssetCount
  const rawStaticHold = opts.maxStaticHold !== undefined ? opts.maxStaticHold : opts.maxStaticHoldSec
  const rawPresets = opts.presets !== undefined ? opts.presets : opts.usedPresets
  const rawTransitions = opts.transitions !== undefined ? opts.transitions : opts.usedTransitions
  const rawArtEnabled = optBool(opts.artTextEnabled, 'artTextEnabled')
  const rawArtUsed = optBool(opts.artTextUsed, 'artTextUsed')

  const mergedSpec = {
    ...baseSpec,
    ...(rawDur !== undefined ? { durationSec: optNum(rawDur, 'duration', 0, { min: 0.1, max: 36000 }) } : {}),
    ...(opts.shots !== undefined ? { shots: optNum(opts.shots, 'shots', 0, { min: 0, max: 10000, integer: true }) } : {}),
    ...(opts.bpm !== undefined ? { bpm: optNum(opts.bpm, 'bpm', 128, { min: 20, max: 300 }) } : {}),
    ...(rawRealAssets !== undefined ? { realAssetCount: optNum(rawRealAssets, 'realAssets', 0, { min: 0, max: 100000, integer: true }) } : {}),
    ...(rawStaticHold !== undefined ? { maxStaticHoldSec: optNum(rawStaticHold, 'maxStaticHold', 0, { min: 0, max: 36000 }) } : {}),
    ...(rawPresets !== undefined ? { usedPresets: parseCsvFlag(rawPresets, 'presets') || [] } : {}),
    ...(rawTransitions !== undefined ? { usedTransitions: parseCsvFlag(rawTransitions, 'transitions') || [] } : {}),
    artTextEnabled: rawArtEnabled !== undefined
      ? rawArtEnabled
      : (baseSpec.artTextEnabled !== undefined ? Boolean(baseSpec.artTextEnabled) : Boolean(sw.artTextHint.enabled)),
    artTextUsed: rawArtUsed !== undefined ? rawArtUsed : Boolean(baseSpec.artTextUsed),
  }

  const cfgFile = inspectStudioConfigFile(dr)
  const gate = evaluateAntiPptGate(mergedSpec)
  const ok = gate.passed && !(strict && gate.warnings.length > 0)
  return {
    ok,
    strict,
    ...gate,
    ...(cfgFile.parseError ? { configWarning: `studio-config.json 损坏：${cfgFile.parseError}` } : (cfgFile.endpointError ? { configWarning: `colab.endpoint 非法：${cfgFile.endpointError}` } : {})),
    switchState: {
      artTextEnabled: sw.artTextHint.enabled,
      colabRemoteDefault: sw.colabRenderHint.enabled,
      colabConfigured: sw.colabRenderHint.colabConfigured,
      renderTarget: sw.renderTarget,
    },
  }
}

function formatAuditStageScorecard(res) {
  const g = res.gate || {}
  const t = res.tasteGate || {}
  const m = res.telemetry || {}
  const sfPct = Number.isFinite(Number(m.staticFrameRatio)) ? `${(Number(m.staticFrameRatio) * 100).toFixed(1)}%` : 'N/A'
  const gScore = Number.isFinite(Number(g.score)) ? `${Math.round(Number(g.score))}/100` : 'N/A'
  const tScore = Number.isFinite(Number(t.score)) ? `${Math.round(Number(t.score))}/100` : 'N/A'
  const lines = [
    `=== DSH 舞台一屏评分卡 (${res.preset || 'custom-stage'}) ===`,
    `综合状态: ${res.ok ? 'PASS 通过' : 'FAIL 未通过'}${res.strict ? ' [strict]' : ''}`,
    `反 PPT 闸门 (antiPptGate): ${g.passed ? '通过' : '未通过'} · ${gScore}`,
    `去 AI 味审美 (tasteGate): ${t.passed ? '通过' : '未通过'} · ${tScore}`,
    `关键遥测: 采样 ${m.sampledFrames ?? 'N/A'} 帧 | 静帧 ${sfPct} | 镜头 ${m.shotCount ?? 'N/A'} | 相机均移 ${m.cameraDeltaAvg ?? 'N/A'} | 弧长 ${m.heroPathArcLen ?? 'N/A'} | 遮罩 ${m.maskTransitionsObserved ?? 'N/A'}`,
  ]
  const issues = [
    ...(Array.isArray(g.violations) ? g.violations.map(v => `[PPT违规] ${v}`) : []),
    ...(Array.isArray(t.violations) ? t.violations.map(v => `[AI味违规] ${v}`) : []),
    ...(Array.isArray(t.warnings) ? t.warnings.map(w => `[审美提醒] ${w}`) : []),
  ]
  if (issues.length) {
    lines.push('问题明细:')
    issues.slice(0, 6).forEach(x => lines.push(`  - ${x}`))
  }
  if (Array.isArray(t.suggestions) && t.suggestions.length) {
    lines.push('修复建议:')
    t.suggestions.slice(0, 4).forEach(x => lines.push(`  - ${x}`))
  }
  return lines.join('\n')
}

async function cmdAuditStage(opts) {
  const strict = optBool(opts.strict, 'strict') === true
  const rawFormat = opts.format !== undefined ? optStr(opts.format, 'format', 'json').trim().toLowerCase() : 'json'
  if (rawFormat !== 'json' && rawFormat !== 'summary') {
    throw new Error(`invalid format: ${rawFormat} (allowed: json, summary)`)
  }
  const fps = optNum(opts.fps, 'fps', 10, { min: 2, max: 60 })
  const rawDur = opts.duration !== undefined ? opts.duration : opts.durationSec
  const durationSec = rawDur !== undefined ? optNum(rawDur, 'duration', undefined, { min: 0.5, max: 300 }) : undefined
  let html
  let recipeId = null
  let motionProfile = null
  if (opts.html !== undefined) {
    const htmlPath = resolve(optStr(opts.html, 'html', '', { required: true }))
    html = await readFile(htmlPath, 'utf8')
  } else {
    const rawPreset = opts.preset !== undefined ? opts.preset : opts.recipe
    const presetId = optStr(rawPreset, 'preset', '', { required: true }).trim()
    const recipes = listShowcaseRecipes()
    const recipe = recipes.find(r => r.id === presetId)
    if (!recipe) {
      throw new Error(`unknown preset: ${presetId || '(empty)'}. Run scaffold-stage --list to see ${recipes.length} available presets.`)
    }
    recipeId = recipe.id
    const rawMotionProfile = opts['motion-profile'] !== undefined
      ? optStr(opts['motion-profile'], 'motion-profile', '', { required: true })
      : (opts.motionProfile !== undefined ? optStr(opts.motionProfile, 'motionProfile', '', { required: true }) : undefined)
    motionProfile = rawMotionProfile !== undefined ? assertValidMotionProfile(rawMotionProfile) : undefined
    let layers = undefined
    if (opts.layers !== undefined) {
      const rawLayersStr = optStr(opts.layers, 'layers', '', { required: true })
      let parsedLayers
      try { parsedLayers = JSON.parse(rawLayersStr) } catch (err) { throw new Error(`invalid JSON for --layers: ${err?.message || err}`) }
      layers = sanitizeLayerBindings(parsedLayers)
    }
    html = buildScaffoldStageHtml(recipe, { durationSec, motionProfile, layers })
  }
  const res = auditStageMotionTelemetry(html, { fps, durationSec, strict })
  const strictGateWarn = strict && Array.isArray(res.gate?.warnings) && res.gate.warnings.length > 0
  const strictTasteViol = strict && Array.isArray(res.tasteGate?.violations) && res.tasteGate.violations.length > 0
  const ok = res.passed && !strictGateWarn && !strictTasteViol
  return {
    ok,
    strict,
    ...(rawFormat === 'summary' ? { format: 'summary' } : {}),
    ...(recipeId ? { preset: recipeId } : {}),
    ...(motionProfile ? { motionProfile } : {}),
    ...res,
  }
}

function cmdExportCapturePlan(opts) {
  const durationSec = optNum(opts.duration !== undefined ? opts.duration : opts.durationSec, 'duration', 8, { min: 0.5, max: 600 })
  const fps = optNum(opts.fps, 'fps', 30, { min: 1, max: 120, integer: true })
  const width = optNum(opts.width, 'width', 1280, { min: 64, max: 7680, integer: true })
  const height = optNum(opts.height, 'height', 720, { min: 64, max: 4320, integer: true })
  const rawPreset = opts.preset !== undefined ? opts.preset : opts.recipe
  const preset = rawPreset !== undefined ? optStr(rawPreset, 'preset', '').trim() : null
  const rawMotionProfile = opts['motion-profile'] !== undefined
    ? optStr(opts['motion-profile'], 'motion-profile', '', { required: true })
    : (opts.motionProfile !== undefined ? optStr(opts.motionProfile, 'motionProfile', '', { required: true }) : undefined)
  const motionProfile = rawMotionProfile !== undefined ? assertValidMotionProfile(rawMotionProfile) : 'kinetic-whip-cut'
  const stageFile = opts['stage-file'] !== undefined ? optStr(opts['stage-file'], 'stage-file', 'stage.html') : optStr(opts.stageFile, 'stageFile', 'stage.html')
  const outputPath = opts.output !== undefined ? optStr(opts.output, 'output', 'out/render.mp4') : optStr(opts.out, 'out', 'out/render.mp4')
  const framePattern = opts['frame-pattern'] !== undefined ? optStr(opts['frame-pattern'], 'frame-pattern', 'frames/frame_%05d.png') : optStr(opts.framePattern, 'framePattern', 'frames/frame_%05d.png')
  return {
    ok: true,
    plan: buildRenderCapturePlan({
      preset,
      motionProfile,
      durationSec,
      fps,
      width,
      height,
      stageFile,
      outputPath,
      framePattern,
    }),
  }
}

async function cmdCaptureStage(opts) {
  const stagePath = resolve(optStr(opts.stage, 'stage', '', { required: true }))
  const outDir = optStr(opts['out-dir'] ?? opts.outDir, 'out-dir', './capture-out')
  const mp4Path = opts.mp4 !== undefined ? optStr(opts.mp4, 'mp4', '', { required: true }) : undefined
  const chromePath = opts.chrome !== undefined ? optStr(opts.chrome, 'chrome', '', { required: true }) : null
  const probeOnly = optBool(opts['probe-only'] ?? opts.probeOnly, 'probe-only') === true
  const allowedRoot = opts.allowedRoot !== undefined ? resolve(optStr(opts.allowedRoot, 'allowedRoot', '', { required: true })) : null
  let plan
  if (opts.plan !== undefined) {
    const planPath = resolve(optStr(opts.plan, 'plan', '', { required: true }))
    plan = JSON.parse(await readFile(planPath, 'utf8'))
  } else {
    plan = buildRenderCapturePlan({
      durationSec: optNum(opts.duration !== undefined ? opts.duration : opts.durationSec, 'duration', 8, { min: 0.5, max: 600 }),
      fps: optNum(opts.fps, 'fps', 30, { min: 1, max: 120, integer: true }),
      width: optNum(opts.width, 'width', 1280, { min: 64, max: 7680, integer: true }),
      height: optNum(opts.height, 'height', 720, { min: 64, max: 4320, integer: true }),
      stageFile: stagePath,
    })
  }
  const spec = buildCaptureExecutionSpec(plan, {
    stagePath,
    outDir,
    mp4Path,
    chromePath,
    allowedRoot,
    probeOnly,
  })
  const commandArgs = [
    'node',
    'scripts/capture-stage-frames.mjs',
    '--stage', spec.stagePath,
    '--out-dir', spec.outDir,
    '--mp4', spec.mp4Path,
    ...(probeOnly ? ['--probe-only'] : []),
  ]
  return {
    ok: true,
    dryRun: true,
    chromeFound: spec.chromeFound,
    ffmpegFound: spec.ffmpegFound,
    command: commandArgs,
    spec,
  }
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
  const dr = optStr(opts.dataRoot, 'dataRoot', join(homedir(), '.dsh', 'creative-orchestrator'))
  const rawTarget = opts.target !== undefined ? optStr(opts.target, 'target', '') : (opts.renderTarget !== undefined ? optStr(opts.renderTarget, 'renderTarget', '') : '')
  const allowLocalFallback = optBool(opts.allowLocalFallback ?? opts['allow-local-fallback'], 'allow-local-fallback') === true
  const gate = resolveColabRoutingGate(dr, rawTarget, allowLocalFallback)
  if (gate.blocked) {
    throw new Error(gate.reason)
  }
  const htmlPath = resolve(optStr(opts.html, 'html', '', { required: true }))
  const outPath = resolve(optStr(opts.out, 'out', '', { required: true }))
  const audioPath = opts.audio !== undefined ? optStr(opts.audio, 'audio', '', { required: true }) : null
  const html = await readFile(htmlPath, 'utf8')
  const width = optNum(opts.width, 'width', 1280, { min: 64, max: 7680, integer: true })
  const height = optNum(opts.height, 'height', 720, { min: 64, max: 4320, integer: true })
  const fps = optNum(opts.fps, 'fps', 30, { min: 1, max: 240 })
  const durationSec = optNum(opts.duration, 'duration', 4, { min: 0.1, max: 3600 })
  const totalFrames = Math.max(1, Math.round(durationSec * fps))
  const parallel = optNum(opts.parallel, 'parallel', 1, { min: 1, max: 8, integer: true })
  const chromiumPath = resolveChromiumExecutable()
  if (!chromiumPath) throw new Error('Chromium executable not found (set DSH_CHROMIUM_PATH)')

  const adapter = createChromiumWebGLRendererAdapter({ chromiumPath })
  const project = { width, height, fps, durationFrames: totalFrames, html }

  if (parallel === 1 || totalFrames < 16) {
    await mkdir(dirname(outPath), { recursive: true })
    const res = await adapter.renderSegment({ startFrame: 0, endFrame: totalFrames }, { project, fps, outputPath: outPath })
    if (audioPath) await muxAudioIfPresent(outPath, audioPath, outPath)
    return { ok: true, parallel: 1, outPath, totalFrames, hasAudio: Boolean(audioPath), result: res }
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
    if (audioPath) await muxAudioIfPresent(outPath, audioPath, outPath)
    return { ok: true, parallel: chunkPaths.length, outPath, totalFrames, chunks: chunkPaths.length, hasAudio: Boolean(audioPath) }
  } finally {
    await rm(tmpDir, { recursive: true, force: true })
  }
}

async function main() {
  const { cmd, opts } = parseArgs(process.argv.slice(2))
  let out
  if (cmd === 'doctor') out = await runStudioDoctor({ mediaRoots: optStr(opts.mediaRoots, 'mediaRoots', '').split(',').filter(Boolean) })
  else if (cmd === 'capabilities') out = await cmdCapabilities()
  else if (cmd === 'bootstrap') {
    const rawLibs = opts.libs !== undefined ? optStr(opts.libs, 'libs', '') : undefined
    const ids = rawLibs !== undefined ? rawLibs.split(',').map(s => s.trim()).filter(Boolean) : undefined
    out = await bootstrapMotionLibraries({ ids })
  } else if (cmd === 'quick-mv') {
    const runId = 'cli-' + Date.now()
    const dr = optStr(opts.dataRoot, 'dataRoot', join(homedir(), '.dsh', 'creative-orchestrator'))
    const mvOut = optStr(opts.out, 'out', 'quick-mv.mp4')
    const mvTopic = optStr(opts.topic, 'topic', '')
    const mvMode = optStr(opts.mode, 'mode', 'sequence')
    const htmlPath = resolve(optStr(opts.htmlOut, 'htmlOut', join(dirname(resolve(mvOut)), 'quick-mv.html')))
    const mvDur = optNum(opts.duration, 'duration', 4, { min: 0.1, max: 3600 })
    await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[1/4 规划]', status: 'running', percent: 15, outPath: mvOut, topic: mvTopic })
    const plan = cmdPlan({ ...opts, duration: mvDur })
    await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[2/4 合成]', status: 'running', percent: 40, outPath: mvOut, topic: mvTopic })
    const composed = await cmdCompose({ ...opts, mode: mvMode, duration: mvDur, out: htmlPath })
    await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[3/4 审计]', status: 'running', percent: 60, outPath: mvOut, topic: mvTopic })
    const audit = await cmdAudit({ html: htmlPath, width: opts.width, height: opts.height, duration: mvDur })
    await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[4/4 渲染]', status: 'running', percent: 75, outPath: mvOut, topic: mvTopic })
    if (!audit.passed) {
      await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[审计未通过]', status: 'failed', outPath: htmlPath, topic: mvTopic })
      out = { ok: false, stage: 'audit', plan, composed, audit }
    } else if (opts.dryRun) {
      await recordCliRun(dr, { id: runId, status: 'completed-dryrun', outPath: htmlPath })
      out = { ok: true, dryRun: true, plan, composed, audit }
    } else {
      try {
        const rendered = await cmdRender({ ...opts, html: htmlPath, out: mvOut, duration: mvDur })
        await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[完成]', status: 'completed', percent: 100, outPath: rendered.outPath })
        out = { ok: true, plan, composed, audit, rendered }
      } catch (err) {
        await recordCliRun(dr, { id: runId, command: 'quick-mv', stage: '[渲染失败]', status: 'failed', outPath: mvOut, topic: mvTopic })
        throw err
      }
    }
  }
  else if (cmd === 'mcp-config') {
    const colabUrl = optStr(opts.colabUrl, 'colabUrl', 'http://127.0.0.1:8888')
    const parallel = optNum(opts.parallel, 'parallel', 4, { min: 1, max: 64, integer: true })
    if (opts.format === 'colab-notebook') {
      out = buildColabSetupNotebook({
        colabUrl,
        renderWorkers: parallel,
        includeBlender: opts.noBlender ? false : true,
      })
    } else {
      out = buildMcpQuickConfig({
        aeHost: optStr(opts.aeHost, 'aeHost', '127.0.0.1'),
        aePort: optNum(opts.aePort, 'aePort', 8765, { min: 1, max: 65535, integer: true }),
        blenderBin: optStr(opts.blenderBin, 'blenderBin', 'blender'),
        colabUrl,
        renderWorkers: parallel,
      })
    }
  }
  else if (cmd === 'colab-notebook') {
    out = buildColabSetupNotebook({
      colabUrl: optStr(opts.colabUrl, 'colabUrl', 'http://127.0.0.1:8888'),
      renderWorkers: optNum(opts.parallel, 'parallel', 4, { min: 1, max: 64, integer: true }),
      includeBlender: opts.noBlender ? false : true,
    })
  }
  else if (cmd === 'ae-edit') {
    const clips = optStr(opts.clips, 'clips', '').split(',').map(s => s.trim()).filter(Boolean).map(p => ({ path: p }))
    const compName = optStr(opts.compName, 'compName', 'DSH_Edited_Timeline')
    const outFile = optStr(opts.out, 'out', 'DSH_Edited_Output.mp4')
    out = {
      ...buildAeEditTimelineScript({
        compName,
        clips,
        audioPath: optStr(opts.audio, 'audio', ''),
        bpm: optNum(opts.bpm, 'bpm', 128, { min: 20, max: 300 }),
        transition: optStr(opts.transition, 'transition', 'whip-pan'),
        speedRamp: optStr(opts.speedRamp, 'speedRamp', 'ae-whip'),
        postFx: optStr(opts.postfx ?? opts.postFx, 'postfx', 'halation'),
        width: optNum(opts.width, 'width', 1920, { min: 64, max: 7680, integer: true }),
        height: optNum(opts.height, 'height', 1080, { min: 64, max: 4320, integer: true }),
        fps: optNum(opts.fps, 'fps', 30, { min: 1, max: 240 }),
        outputPath: outFile,
      }),
      aerender: buildAeRenderCommand({ compName, outputPath: outFile }),
    }
  }
  else if (cmd === 'ae-script') {
    const compName = optStr(opts.compName, 'compName', 'DSH_Master_Comp')
    const outFile = optStr(opts.out, 'out', 'DSH_Master_Render.mp4')
    out = {
      ...buildAeExtendScript({
        compName,
        width: optNum(opts.width, 'width', 1920, { min: 64, max: 7680, integer: true }),
        height: optNum(opts.height, 'height', 1080, { min: 64, max: 4320, integer: true }),
        fps: optNum(opts.fps, 'fps', 30, { min: 1, max: 240 }),
        durationSec: optNum(opts.duration, 'duration', 6, { min: 0.1, max: 3600 }),
        title: optStr(opts.title, 'title', 'DSH AE + MCP'),
        subtitle: optStr(opts.subtitle, 'subtitle', 'Automated 3D Camera & Optical Post-FX'),
        postFx: optStr(opts.postfx ?? opts.postFx, 'postfx', 'halation'),
        outputPath: outFile,
      }),
      aerender: buildAeRenderCommand({ compName, outputPath: outFile }),
    }
  }
  else if (cmd === 'blender-script') {
    out = buildBlenderPythonScript({
      preset: optStr(opts.preset, 'preset', 'chrome-orb-studio'),
      title: optStr(opts.title, 'title', 'DSH BLENDER HERO'),
      subtitle: optStr(opts.subtitle, 'subtitle', ''),
      cutoutImagePath: optStr(opts.cutout, 'cutout', ''),
      engine: optStr(opts.engine, 'engine', 'CYCLES'),
      gpuDevice: optStr(opts.gpu, 'gpu', 'AUTO'),
      width: optNum(opts.width, 'width', 1280, { min: 64, max: 7680, integer: true }),
      height: optNum(opts.height, 'height', 720, { min: 64, max: 4320, integer: true }),
      fps: optNum(opts.fps, 'fps', 30, { min: 1, max: 240 }),
      durationSec: optNum(opts.duration, 'duration', 4, { min: 0.1, max: 3600 }),
    })
  }
  else if (cmd === 'workflow') {
    const outDir = resolve(optStr(opts.outDir ?? opts.out, opts.outDir !== undefined ? 'outDir' : 'out', './dsh-3d-workflow-out'))
    const localAssets = optStr(opts.assets, 'assets', '').split(',').map(s => s.trim()).filter(Boolean)
    const assetUrls = optStr(opts.urls, 'urls', '').split(',').map(s => s.trim()).filter(Boolean)
    out = await runFull3dProductionWorkflow({
      topic: optStr(opts.topic, 'topic', 'DSH 3D SPATIAL PRODUCTION'),
      subtitle: optStr(opts.subtitle, 'subtitle', 'Real Cutout -> 3D Camera Rig -> Optical Master'),
      outputDir: outDir,
      allowedRoots: [outDir, ...localAssets.map(p => dirname(resolve(p)))],
      assetUrls,
      localAssetPaths: localAssets,
      cutoutMode: optStr(opts.cutoutMode, 'cutoutMode', 'rembg-u2net'),
      style: optStr(opts.style, 'style', 'apple-obsidian'),
      rigStyle: optStr(opts.rigStyle, 'rigStyle', 'corridor-bank'),
      stagingMode: optStr(opts.stagingMode, 'stagingMode', '3d-cutout-stage'),
      postFx: optStr(opts.postfx ?? opts.postFx, 'postfx', 'halation'),
      width: optNum(opts.width, 'width', 1280, { min: 64, max: 7680, integer: true }),
      height: optNum(opts.height, 'height', 720, { min: 64, max: 4320, integer: true }),
      fps: optNum(opts.fps, 'fps', 30, { min: 1, max: 240 }),
      durationSec: optNum(opts.duration, 'duration', 6, { min: 0.1, max: 3600 }),
      bpm: optNum(opts.bpm, 'bpm', 128, { min: 20, max: 300 }),
      beatsPerCut: optNum(opts.beatsPerCut, 'beatsPerCut', 4, { min: 0.25, max: 64 }),
      remoteColabSecret: optStr(opts.secret, 'secret', ''),
      importGlbPaths: optStr(opts.glbs, 'glbs', '').split(',').map(s => s.trim()).filter(Boolean),
      hdriPath: optStr(opts.hdri, 'hdri', ''),
      fStop: optNum(opts.fstop ?? opts.fStop, 'fstop', 4.0, { min: 0.5, max: 64 }),
      scultaOperations: optStr(opts.sculta, 'sculta', '').split('|').map(s => s.trim()).filter(Boolean),
      transparentOverlayPaths: optStr(opts.overlays, 'overlays', '').split(',').map(s => s.trim()).filter(Boolean),
    })
  }
  else if (cmd === 'inspect-frame') {
    const rawFrame = opts.frame !== undefined ? optStr(opts.frame, 'frame', '', { required: true }) : optStr(opts.input, 'input', '', { required: true })
    const framePath = resolve(rawFrame)
    out = await inspectBlenderPreviewFrame({ framePath })
  }
  else if (cmd === 'plan') out = cmdPlan(opts)
  else if (cmd === 'compose') out = await cmdCompose(opts)
  else if (cmd === 'audit') out = await cmdAudit(opts)
  else if (cmd === 'audit-reel') out = await cmdAuditReel(opts)
  else if (cmd === 'audit-stage') out = await cmdAuditStage(opts)
  else if (cmd === 'pace-review') {
    const durationSec = opts.duration !== undefined ? optNum(opts.duration, 'duration', 8, { min: 0.5, max: 600 }) : undefined
    const fps = opts.fps !== undefined ? optNum(opts.fps, 'fps', 10, { min: 2, max: 60 }) : 10
    const windowSec = opts.window !== undefined ? optNum(opts.window, 'window', 2, { min: 0.25, max: 120 }) : undefined
    let stageHtml
    if (opts.stage !== undefined) {
      const stagePath = resolve(optStr(opts.stage, 'stage', '', { required: true }))
      if (!existsSync(stagePath)) throw new Error(`stage HTML not found: ${stagePath}`)
      stageHtml = readFileSync(stagePath, 'utf8')
    } else {
      const presetId = opts.preset !== undefined ? optStr(opts.preset, 'preset', '', { required: true }) : optStr(opts.recipe, 'recipe', '', { required: true })
      const recipes = listShowcaseRecipes()
      const recipe = recipes.find((r) => r.id === presetId)
      if (!recipe) throw new Error(`unknown preset: ${presetId}`)
      stageHtml = buildScaffoldStageHtml(recipe, {
        durationSec: durationSec ?? 8,
        motionProfile: opts['motion-profile'] !== undefined ? assertValidMotionProfile(optStr(opts['motion-profile'], 'motion-profile')) : undefined,
        textureStyle: opts['texture-style'] !== undefined ? optStr(opts['texture-style'], 'texture-style') : undefined,
      })
    }
    const audit = auditStageMotionTelemetry(stageHtml, { fps, durationSec })
    const pace = analyzeStagePace(audit, { durationSec: durationSec ?? audit.telemetry.durationSec, windowSec })
    if (opts.out !== undefined) {
      const outPath = resolve(optStr(opts.out, 'out', '', { required: true }))
      await mkdir(dirname(outPath), { recursive: true })
      await writeFile(outPath, JSON.stringify(pace, null, 2) + '\n', 'utf8')
      out = { ok: true, outPath, ...pace }
    } else {
      out = { ok: true, ...pace }
    }
  }
  else if (cmd === 'recover-jobs') {
    const storeDir = opts['store-dir'] !== undefined
      ? optStr(opts['store-dir'], 'store-dir', '', { required: true })
      : optStr(opts.storeDir, 'storeDir', '', { required: true })
    const dryRun = optBool(opts['dry-run'] ?? opts.dryRun, 'dry-run') === true
    out = { ok: true, ...recoverIncompleteJobs(storeDir, { dryRun }) }
  }
  else if (cmd === 'verify-manifest') {
    const assertSafeVmPath = (p, label) => {
      const s = String(p ?? '').trim()
      if (!s || s.includes('\0')) throw new Error(`invalid ${label} path`)
      if (s.split(/[\\/]/).includes('..')) throw new Error(`path traversal is not allowed in ${label}: ${s}`)
      return resolve(s)
    }
    const manifestPath = assertSafeVmPath(optStr(opts.manifest, 'manifest', '', { required: true }), 'manifest')
    if (!existsSync(manifestPath)) throw new Error(`manifest not found: ${manifestPath}`)
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    let stageHtml = undefined
    if (opts.stage !== undefined) {
      const sp = assertSafeVmPath(optStr(opts.stage, 'stage', '', { required: true }), 'stage')
      if (!existsSync(sp)) throw new Error(`stage HTML not found: ${sp}`)
      stageHtml = readFileSync(sp, 'utf8')
    }
    let config = undefined
    if (opts.config !== undefined) {
      const rawCfg = optStr(opts.config, 'config', '', { required: true }).trim()
      const cfgTxt = rawCfg.startsWith('{') ? rawCfg : readFileSync(assertSafeVmPath(rawCfg, 'config'), 'utf8')
      config = JSON.parse(cfgTxt)
    }
    let capturePlan = undefined
    const rawPlan = opts['capture-plan'] ?? opts.capturePlan
    if (rawPlan !== undefined) {
      const cp = assertSafeVmPath(optStr(rawPlan, 'capture-plan', '', { required: true }), 'capture-plan')
      capturePlan = JSON.parse(readFileSync(cp, 'utf8'))
    }
    let mp4BytesOrPath = undefined
    let mp4Probe = undefined
    if (opts.mp4 !== undefined) {
      const mp = assertSafeVmPath(optStr(opts.mp4, 'mp4', '', { required: true }), 'mp4')
      mp4BytesOrPath = mp
      mp4Probe = probeMp4Specs(mp)
    }
    const expectAudio = optBool(opts['expect-audio'] ?? opts.expectAudio, 'expect-audio') === true
    const expected = expectAudio
      ? { ...(manifest.expected && typeof manifest.expected === 'object' ? manifest.expected : {}), requireAudio: true }
      : undefined
    const strict = optBool(opts.strict, 'strict') === true
    const res = verifyProductionManifest(manifest, { stageHtml, config, capturePlan, mp4BytesOrPath, mp4Probe, expected })
    out = { ok: res.committed || !strict, strict, manifestPath, ...res }
  }
  else if (cmd === 'rehearse-script') {
    const rawFormat = opts.format !== undefined ? optStr(opts.format, 'format', 'json').trim().toLowerCase() : 'json'
    if (rawFormat !== 'json' && rawFormat !== 'summary') {
      throw new Error(`invalid format: ${rawFormat} (allowed: json, summary)`)
    }
    const assertSafeCliPath = (p, label) => {
      const s = String(p ?? '').trim()
      if (!s || s.includes('\0')) throw new Error(`invalid ${label} path`)
      if (s.split(/[\\/]/).includes('..')) throw new Error(`path traversal is not allowed in ${label}: ${s}`)
      return resolve(s)
    }
    const readJsonOrInline = (raw, label) => {
      const s = optStr(raw, label, '', { required: true }).trim()
      const txt = (s.startsWith('{') || s.startsWith('['))
        ? s
        : readFileSync(assertSafeCliPath(s, label), 'utf8')
      try { return JSON.parse(txt) } catch (err) { throw new Error(`invalid JSON/file for --${label}: ${err?.message || err}`) }
    }
    let script = ''
    if (opts.script !== undefined) {
      const rawScript = optStr(opts.script, 'script', '', { required: true })
      const candidate = resolve(rawScript.trim())
      if (!rawScript.includes('\n') && !rawScript.includes('\0') && !rawScript.split(/[\\/]/).includes('..') && existsSync(candidate)) {
        script = readFileSync(candidate, 'utf8')
      } else {
        script = rawScript
      }
    }
    const words = opts.words !== undefined ? readJsonOrInline(opts.words, 'words') : undefined
    const pace = opts.pace !== undefined ? readJsonOrInline(opts.pace, 'pace') : undefined
    const overrides = opts.overrides !== undefined ? readJsonOrInline(opts.overrides, 'overrides') : undefined
    const durationSec = opts.duration !== undefined ? optNum(opts.duration, 'duration', 8, { min: 0.5, max: 600 }) : undefined
    const title = opts.title !== undefined ? optStr(opts.title, 'title', 'DSH Timed Script Rehearsal') : undefined

    const rehearsal = buildTimedScriptRehearsal({ script, words, durationSec, pace, overrides, title })
    const html = buildRehearsalStageHtml(rehearsal)

    let outPath = null
    if (opts.out !== undefined) {
      outPath = assertSafeCliPath(optStr(opts.out, 'out', '', { required: true }), 'out')
      await mkdir(dirname(outPath), { recursive: true })
      await writeFile(outPath, html, 'utf8')
    }
    let jsonOutPath = null
    const rawJsonOut = opts['json-out'] ?? opts.jsonOut
    if (rawJsonOut !== undefined) {
      jsonOutPath = assertSafeCliPath(optStr(rawJsonOut, 'json-out', '', { required: true }), 'json-out')
      await mkdir(dirname(jsonOutPath), { recursive: true })
      await writeFile(jsonOutPath, JSON.stringify(rehearsal, null, 2) + '\n', 'utf8')
    }
    out = {
      ok: true,
      ...(rawFormat === 'summary' ? { format: 'summary' } : {}),
      ...(outPath ? { outPath } : {}),
      ...(jsonOutPath ? { jsonOutPath } : {}),
      ...rehearsal,
    }
  }
  else if (cmd === 'export-capture-plan') out = cmdExportCapturePlan(opts)
  else if (cmd === 'capture-stage') out = await cmdCaptureStage(opts)
  else if (cmd === 'produce-reel') {
    const rawFormat = opts.format !== undefined ? optStr(opts.format, 'format', 'json').trim().toLowerCase() : 'json'
    if (rawFormat !== 'json' && rawFormat !== 'summary') {
      throw new Error(`invalid format: ${rawFormat} (allowed: json, summary)`)
    }
    let layers = undefined
    if (opts.layers !== undefined) {
      const rawLayersStr = optStr(opts.layers, 'layers', '', { required: true })
      try { layers = JSON.parse(rawLayersStr) } catch (err) { throw new Error(`invalid JSON for --layers: ${err?.message || err}`) }
    }
    let overrides = undefined
    if (opts.overrides !== undefined) {
      const rawOvStr = optStr(opts.overrides, 'overrides', '', { required: true }).trim()
      const jsonText = (rawOvStr.startsWith('{') || rawOvStr.startsWith('['))
        ? rawOvStr
        : (existsSync(resolve(rawOvStr)) ? readFileSync(resolve(rawOvStr), 'utf8') : rawOvStr)
      try { overrides = JSON.parse(jsonText) } catch (err) { throw new Error(`invalid JSON/file for --overrides: ${err?.message || err}`) }
    }
    const pipeRes = await runReelPipeline({
      preset: opts.preset !== undefined ? optStr(opts.preset, 'preset', '', { required: true }) : optStr(opts.recipe, 'recipe', '', { required: true }),
      motionProfile: opts['motion-profile'] !== undefined ? optStr(opts['motion-profile'], 'motion-profile') : (opts.motionProfile !== undefined ? optStr(opts.motionProfile, 'motionProfile') : undefined),
      textureStyle: opts['texture-style'] !== undefined ? optStr(opts['texture-style'], 'texture-style') : (opts.textureStyle !== undefined ? optStr(opts.textureStyle, 'textureStyle') : undefined),
      layers,
      overrides,
      durationSec: opts.duration !== undefined ? optNum(opts.duration, 'duration', 8, { min: 0.5, max: 300 }) : (opts.durationSec !== undefined ? optNum(opts.durationSec, 'durationSec', 8, { min: 0.5, max: 300 }) : undefined),
      fps: opts.fps !== undefined ? optNum(opts.fps, 'fps', 30, { min: 1, max: 120, integer: true }) : undefined,
      width: opts.width !== undefined ? optNum(opts.width, 'width', 1280, { min: 64, max: 7680, integer: true }) : undefined,
      height: opts.height !== undefined ? optNum(opts.height, 'height', 720, { min: 64, max: 4320, integer: true }) : undefined,
      outDir: opts['out-dir'] !== undefined ? optStr(opts['out-dir'], 'out-dir') : (opts.outDir !== undefined ? optStr(opts.outDir, 'outDir') : undefined),
      allowedRoot: opts['allowed-root'] !== undefined ? optStr(opts['allowed-root'], 'allowed-root') : (opts.allowedRoot !== undefined ? optStr(opts.allowedRoot, 'allowedRoot') : undefined),
      dataRoot: opts.dataRoot !== undefined ? optStr(opts.dataRoot, 'dataRoot') : undefined,
      jobStoreDir: opts['job-store-dir'] !== undefined ? optStr(opts['job-store-dir'], 'job-store-dir') : (opts.jobStoreDir !== undefined ? optStr(opts.jobStoreDir, 'jobStoreDir') : undefined),
      idempotencyKey: opts['idempotency-key'] !== undefined ? optStr(opts['idempotency-key'], 'idempotency-key') : (opts.idempotencyKey !== undefined ? optStr(opts.idempotencyKey, 'idempotencyKey') : undefined),
      fourthWall: optBool(opts['fourth-wall'] ?? opts.fourthWall, 'fourth-wall') === true,
      withAudio: optBool(opts['with-audio'] ?? opts.withAudio, 'with-audio') === true,
      strict: optBool(opts.strict, 'strict') === true,
      strictTaste: optBool(opts['strict-taste'] ?? opts.strictTaste, 'strict-taste') === true,
      dryRun: optBool(opts['dry-run'] ?? opts.dryRun, 'dry-run') === true,
      render: optBool(opts.render, 'render') === true,
      mp4: opts.mp4 !== undefined ? optStr(opts.mp4, 'mp4') : undefined,
      engine: opts.engine !== undefined ? optStr(opts.engine, 'engine') : undefined,
    })
    out = { ...pipeRes, ...(rawFormat === 'summary' ? { format: 'summary' } : {}) }
  }
  else if (cmd === 'scaffold-stage') {
    const recipes = listShowcaseRecipes()
    if (opts.list) {
      out = { ok: true, count: recipes.length, presets: recipes.map(r => ({ id: r.id, name: r.name, technique: r.technique, accent: r.accent, bg: r.bg, fps: r.fps })) }
    } else {
      const presetId = optStr(opts.preset, 'preset', '', { required: true }).trim()
      const recipe = recipes.find(r => r.id === presetId)
      if (!recipe) {
        throw new Error(`unknown preset: ${presetId || '(empty)'}. Run with --list to see ${recipes.length} available presets.`)
      }
      const rawDur = opts.duration !== undefined ? opts.duration : opts.durationSec
      const durationSec = rawDur !== undefined ? optNum(rawDur, 'duration', undefined, { min: Number.MIN_VALUE, max: 3600 }) : undefined
      if (durationSec !== undefined && durationSec <= 0) {
        throw new Error(`invalid duration: ${rawDur} (expected 0 < seconds <= 3600)`)
      }
      const dr = optStr(opts.dataRoot, 'dataRoot', join(homedir(), '.dsh', 'creative-orchestrator'))
      const swDefaults = getCliSwitchDefaults(dr)
      const rawTarget = opts.target !== undefined ? optStr(opts.target, 'target', '') : (opts.renderTarget !== undefined ? optStr(opts.renderTarget, 'renderTarget', '') : '')
      const renderTarget = (rawTarget || swDefaults.renderTarget || 'local').toLowerCase()
      const rawMotionProfile = opts['motion-profile'] !== undefined
        ? optStr(opts['motion-profile'], 'motion-profile', '', { required: true })
        : (opts.motionProfile !== undefined ? optStr(opts.motionProfile, 'motionProfile', '', { required: true }) : undefined)
      const motionProfile = rawMotionProfile !== undefined ? assertValidMotionProfile(rawMotionProfile) : undefined
      let layers = undefined
      if (opts.layers !== undefined) {
        const rawLayersStr = optStr(opts.layers, 'layers', '', { required: true })
        let parsedLayers
        try { parsedLayers = JSON.parse(rawLayersStr) } catch (err) { throw new Error(`invalid JSON for --layers: ${err?.message || err}`) }
        layers = sanitizeLayerBindings(parsedLayers)
      }
      const html = buildScaffoldStageHtml(recipe, {
        title: opts.title !== undefined ? optStr(opts.title, 'title') : undefined,
        renderTarget,
        durationSec,
        motionProfile,
        layers,
        artTextHint: swDefaults.artTextHint,
        colabRenderHint: swDefaults.colabRenderHint,
      })
      const allowedRoot = opts.allowedRoot !== undefined ? resolve(optStr(opts.allowedRoot, 'allowedRoot', '', { required: true })) : process.cwd()
      const targetOut = opts.out !== undefined ? optStr(opts.out, 'out', '', { required: true }) : `dsh-stage-${recipe.id}.html`
      const writtenPath = writeScaffoldStageFile(targetOut, html, { allowedRoot })
      const autoAudit = optBool(opts['auto-audit'] ?? opts.autoAudit, 'auto-audit') === true
      let telemetrySummary = undefined
      if (autoAudit) {
        const auditRes = auditStageMotionTelemetry(html, { durationSec })
        telemetrySummary = {
          passed: auditRes.passed,
          score: auditRes.score,
          ...auditRes.telemetry,
        }
      }
      out = {
        ok: true,
        outPath: writtenPath,
        preset: recipe.id,
        technique: recipe.technique,
        renderTarget,
        ...(motionProfile ? { motionProfile } : {}),
        ...(layers ? { boundLayers: Object.keys(layers) } : {}),
        ...(telemetrySummary ? { telemetry: telemetrySummary } : {}),
        artTextHint: swDefaults.artTextHint,
        artTextEnabled: swDefaults.artTextHint,
        colabRenderHint: swDefaults.colabRenderHint,
        ...(swDefaults.artTextHint ? { warnings: ['已开启 autoArtText，但脚手架模板未确认启用艺术字，请在成片中核实并启用。'] } : {}),
        ...(inspectStudioConfigFile(dr).parseError ? { configWarning: `studio-config.json 损坏：${inspectStudioConfigFile(dr).parseError}` } : {}),
      }
    }
  }
  else if (cmd === 'report-run') {
    const dr = optStr(opts.dataRoot, 'dataRoot', join(homedir(), '.dsh', 'creative-orchestrator'))
    const parseCsv = (v, flagName) => {
      if (v === undefined || v === null || v === '') return undefined
      return optStr(v, flagName, '').split(',').map(s => s.trim()).filter(Boolean)
    }
    const id = optStr(opts.id, 'id', '', { required: true }).trim()
    const parsedPercent = opts.percent !== undefined ? optNum(opts.percent, 'percent', undefined, { min: 0, max: 100 }) : undefined
    const strictGate = optBool(opts.strictGate ?? opts['strict-gate'], 'strict-gate') === true
    const strictTaste = optBool(opts.strictTaste ?? opts['strict-taste'], 'strict-taste') === true
    const rawPresets = parseCsv(opts.presets ?? opts.usedPresets, 'presets')
    const rawTransitions = parseCsv(opts.transitions ?? opts.usedTransitions, 'transitions')
    const cfgFile = inspectStudioConfigFile(dr)
    const swDefaults = getCliSwitchDefaults(dr)

    const hasGateInput = Boolean(
      opts.spec !== undefined ||
      opts.duration !== undefined || opts.durationSec !== undefined ||
      opts.shots !== undefined ||
      opts.realAssets !== undefined || opts.realAssetCount !== undefined ||
      opts.maxStaticHold !== undefined || opts.maxStaticHoldSec !== undefined ||
      rawPresets !== undefined || rawTransitions !== undefined
    )

    let effectivePresets = rawPresets
    let effectiveTransitions = rawTransitions
    let antiPptGate = { status: 'unverified', passed: null, score: null, violations: [], warnings: [] }
    if (hasGateInput) {
      let baseSpec = {}
      if (opts.spec !== undefined) {
        const specPath = resolve(optStr(opts.spec, 'spec', '', { required: true }))
        const parsed = JSON.parse(await readFile(specPath, 'utf8'))
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('--spec JSON must be an object')
        }
        baseSpec = parsed
        if (effectivePresets === undefined && Array.isArray(baseSpec.usedPresets)) {
          effectivePresets = baseSpec.usedPresets.filter(x => typeof x === 'string').map(x => x.trim()).filter(Boolean)
        }
        if (effectiveTransitions === undefined && Array.isArray(baseSpec.usedTransitions)) {
          effectiveTransitions = baseSpec.usedTransitions.filter(x => typeof x === 'string').map(x => x.trim()).filter(Boolean)
        }
      }
      const rawDur = opts.duration !== undefined ? opts.duration : opts.durationSec
      const rawRealAssets = opts.realAssets !== undefined ? opts.realAssets : opts.realAssetCount
      const rawStaticHold = opts.maxStaticHold !== undefined ? opts.maxStaticHold : opts.maxStaticHoldSec
      const rawArtEnabled = optBool(opts.artTextEnabled, 'artTextEnabled')
      const rawArtUsed = optBool(opts.artTextUsed, 'artTextUsed')
      const mergedSpec = {
        ...baseSpec,
        ...(rawDur !== undefined ? { durationSec: optNum(rawDur, 'duration', 0, { min: 0.1, max: 36000 }) } : {}),
        ...(opts.shots !== undefined ? { shots: optNum(opts.shots, 'shots', 0, { min: 0, max: 10000, integer: true }) } : {}),
        ...(opts.bpm !== undefined ? { bpm: optNum(opts.bpm, 'bpm', 128, { min: 20, max: 300 }) } : {}),
        ...(rawRealAssets !== undefined ? { realAssetCount: optNum(rawRealAssets, 'realAssets', 0, { min: 0, max: 100000, integer: true }) } : {}),
        ...(rawStaticHold !== undefined ? { maxStaticHoldSec: optNum(rawStaticHold, 'maxStaticHold', 0, { min: 0, max: 36000 }) } : {}),
        ...(rawPresets !== undefined ? { usedPresets: rawPresets } : {}),
        ...(rawTransitions !== undefined ? { usedTransitions: rawTransitions } : {}),
        artTextEnabled: rawArtEnabled !== undefined
          ? rawArtEnabled
          : (baseSpec.artTextEnabled !== undefined ? Boolean(baseSpec.artTextEnabled) : Boolean(swDefaults.artTextHint)),
        artTextUsed: rawArtUsed !== undefined ? rawArtUsed : Boolean(baseSpec.artTextUsed),
      }
      const g = evaluateAntiPptGate(mergedSpec)
      antiPptGate = {
        status: g.passed ? 'passed' : 'failed',
        passed: g.passed,
        score: g.score,
        violations: g.violations,
        warnings: g.warnings,
      }
    }

    let stageTelemetry = undefined
    let tasteGate = { status: 'unverified', passed: null, score: null, violations: [], warnings: [] }
    const rawStageTelJson = opts['stage-telemetry-json'] ?? opts.stageTelemetryJson
    if (rawStageTelJson !== undefined) {
      const jsonText = optStr(rawStageTelJson, 'stage-telemetry-json', '', { required: true })
      try {
        stageTelemetry = JSON.parse(jsonText)
      } catch (err) {
        throw new Error(`invalid JSON for --stage-telemetry-json: ${err?.message || err}`)
      }
    }
    if (opts.stage !== undefined && typeof opts.stage === 'string' && /\.html?$/i.test(opts.stage.trim())) {
      const stagePath = resolve(optStr(opts.stage, 'stage', '', { required: true }))
      if (existsSync(stagePath)) {
        const stageHtml = await readFile(stagePath, 'utf8')
        const stageAudit = auditStageMotionTelemetry(stageHtml, {})
        stageTelemetry = {
          sampledFrames: stageAudit.telemetry.sampledFrames,
          staticFrameRatio: stageAudit.telemetry.staticFrameRatio,
          cameraDeltaAvg: stageAudit.telemetry.cameraDeltaAvg,
          heroPathArcLen: stageAudit.telemetry.heroPathArcLen,
          maskTransitionsObserved: stageAudit.telemetry.maskTransitionsObserved,
        }
        if (antiPptGate.status === 'unverified') {
          antiPptGate = {
            status: stageAudit.passed ? 'passed' : 'failed',
            passed: stageAudit.passed,
            score: stageAudit.score,
            violations: stageAudit.gate.violations,
            warnings: stageAudit.gate.warnings,
          }
        }
        if (stageAudit.tasteGate && typeof stageAudit.tasteGate === 'object') {
          tasteGate = {
            status: stageAudit.tasteGate.passed ? 'passed' : 'failed',
            passed: Boolean(stageAudit.tasteGate.passed),
            score: stageAudit.tasteGate.score,
            violations: stageAudit.tasteGate.violations || [],
            warnings: stageAudit.tasteGate.warnings || [],
          }
        }
      }
    }

    const renderTarget = opts.renderTarget !== undefined ? optStr(opts.renderTarget, 'renderTarget') : (opts.target !== undefined ? optStr(opts.target, 'target') : undefined)
    const entry = {
      id,
      command: opts.command !== undefined ? optStr(opts.command, 'command', 'external-render') : 'external-render',
      status: opts.status !== undefined ? optStr(opts.status, 'status') : undefined,
      stage: opts.stage !== undefined ? optStr(opts.stage, 'stage') : undefined,
      percent: parsedPercent,
      topic: opts.topic !== undefined ? optStr(opts.topic, 'topic') : undefined,
      outPath: opts.out !== undefined ? optStr(opts.out, 'out') : (opts.outPath !== undefined ? optStr(opts.outPath, 'outPath') : undefined),
      renderTarget,
      usedPresets: effectivePresets,
      usedTransitions: effectiveTransitions,
      artTextHint: optBool(opts.artTextHint, 'artTextHint'),
      colabRenderHint: optBool(opts.colabRenderHint, 'colabRenderHint'),
      antiPptGate,
      tasteGate,
      ...(stageTelemetry !== undefined ? { stageTelemetry } : {}),
    }
    const run = await upsertCliRun(dr, entry, { defaults: swDefaults })
    const warnings = []
    if (String(renderTarget || run.renderTarget || '').toLowerCase() === 'colab' && !cfgFile.endpointValid) {
      warnings.push(cfgFile.endpointError
        ? `已上报 renderTarget=colab，但 colab.endpoint 非法：${cfgFile.endpointError}`
        : '已上报 renderTarget=colab，但 studio-config.json 未配置有效的 http(s) colab.endpoint')
    }
    if (cfgFile.parseError) {
      warnings.push(`studio-config.json 损坏：${cfgFile.parseError}`)
    }
    const strictGateFail = strictGate && antiPptGate.status !== 'passed'
    const strictTasteFail = strictTaste && Array.isArray(tasteGate.violations) && tasteGate.violations.length > 0
    out = {
      ok: !strictGateFail && !strictTasteFail,
      strictGate,
      strictTaste,
      antiPptGate,
      tasteGate,
      ...(warnings.length ? { warnings } : {}),
      run,
    }
  }
  else if (cmd === 'render') {
    const runId = 'cli-' + Date.now()
    const dr = optStr(opts.dataRoot, 'dataRoot', join(homedir(), '.dsh', 'creative-orchestrator'))
    const outPreview = optStr(opts.out, 'out', '')
    await recordCliRun(dr, { id: runId, command: 'render', status: 'running', outPath: outPreview })
    try {
      out = await cmdRender(opts)
      await recordCliRun(dr, { id: runId, status: 'completed', outPath: out.outPath })
    } catch (err) {
      await recordCliRun(dr, { id: runId, status: 'failed', stage: '[渲染失败]', outPath: outPreview })
      throw err
    }
  }
  else if (cmd === 'edit') {
    const clips = optStr(opts.clips, 'clips', '').split(',').map(s => s.trim()).filter(Boolean).map(p => ({ path: resolve(p) }))
    const outPath = resolve(optStr(opts.out, 'out', 'edited.mp4'))
    const plan = buildBeatCutEditPlan({
      clips,
      bpm: optNum(opts.bpm, 'bpm', 128, { min: 20, max: 300 }),
      transition: optStr(opts.transition, 'transition', 'circleopen'),
      speedRamp: optStr(opts.speedRamp, 'speedRamp', 'ae-whip'),
      postFx: optStr(opts.postfx ?? opts.postFx, 'postfx', 'cyber-rgb'),
      width: optNum(opts.width, 'width', 1280, { min: 64, max: 7680, integer: true }),
      height: optNum(opts.height, 'height', 720, { min: 64, max: 4320, integer: true }),
      fps: optNum(opts.fps, 'fps', 30, { min: 1, max: 240 }),
    })
    if (!plan.ok || opts.dryRun) out = plan
    else out = await executePostEdit({ plan, outputPath: outPath, audioPath: opts.audio !== undefined ? resolve(optStr(opts.audio, 'audio', '', { required: true })) : null, allowedRoots: [dirname(outPath), ...clips.map(c => dirname(c.path))] })
  }
  else {
    out = {
      ok: true,
      usage: 'dsh-studio <capabilities|bootstrap|plan|compose|audit|audit-reel|audit-stage|pace-review|rehearse-script|verify-manifest|recover-jobs|export-capture-plan|capture-stage|produce-reel|scaffold-stage|report-run|render|quick-mv|workflow|inspect-frame> [--flags]',
      examples: [
        'dsh-studio capabilities',
        'dsh-studio plan --topic "FUTURE" --duration 30 --bpm 128',
        'dsh-studio compose --mode sequence --out scene.html',
        'dsh-studio audit --html scene.html',
        'dsh-studio render --html scene.html --out out.mp4 --parallel 4',
      ],
    }
  }
  if (cmd === 'audit-stage' && out && out.format === 'summary') {
    console.log(formatAuditStageScorecard(out))
  } else if (cmd === 'produce-reel' && out && out.format === 'summary') {
    console.log(formatReelPipelineScorecard(out))
  } else if (cmd === 'rehearse-script' && out && out.format === 'summary') {
    console.log(formatRehearsalSummary(out))
  } else {
    console.log(JSON.stringify(out, null, 2))
  }
  if (cmd === 'produce-reel' && out && out.ok === false) process.exit(2)
  if (cmd !== 'produce-reel' && out && out.passed === false) process.exit(2)
  if (cmd === 'audit-reel' && out && out.strict && Array.isArray(out.warnings) && out.warnings.length > 0) process.exit(2)
  if (cmd === 'audit-stage' && out && out.strict && ((Array.isArray(out.gate?.warnings) && out.gate.warnings.length > 0) || (Array.isArray(out.tasteGate?.violations) && out.tasteGate.violations.length > 0))) process.exit(2)
  if (cmd === 'report-run' && out && out.strictGate && out.antiPptGate?.status !== 'passed') process.exit(2)
  if (cmd === 'report-run' && out && out.strictTaste && Array.isArray(out.tasteGate?.violations) && out.tasteGate.violations.length > 0) process.exit(2)
  if (cmd === 'verify-manifest' && out && out.strict && out.status !== 'COMMITTED') process.exit(2)
}

main().catch(err => {
  console.error(JSON.stringify({ ok: false, error: err?.message || String(err) }))
  process.exit(1)
})
