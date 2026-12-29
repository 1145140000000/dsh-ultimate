/**
 * Deterministic One-Shot Reel Production Pipeline (`v3.0.67`, ESM).
 *
 * Chains the existing verified modules in a single atomic workflow so agents
 * cannot skip motion sampling or design-restraint gates:
 *   1. `buildScaffoldStageHtml()` -> stage HTML
 *   2. `auditStageMotionTelemetry()` -> real frame sampling + antiPptGate + tasteGate
 *   3. `buildRenderCapturePlan()` -> shell-free Playwright/CDP capture & FFmpeg plan
 *   4. `upsertCliRun()` -> persistent run receipt (skipped when `dryRun: true`)
 */

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __RP_DIR = dirname(fileURLToPath(import.meta.url))
const DEFAULT_CAPTURE_SCRIPT = resolve(__RP_DIR, '../../scripts/capture-stage-frames.mjs')
const ALLOWED_ENGINES = new Set(['auto', 'playwright', 'cdp'])
import {
  listShowcaseRecipes,
  buildScaffoldStageHtml,
  writeScaffoldStageFile,
  assertSafeOutputPath,
} from './stage-scaffold.js'
import { assertValidMotionProfile } from './motion-choreographer.js'
import { sanitizeLayerBindings } from './secondary-fx-layer.js'
import { auditStageMotionTelemetry } from './stage-motion-telemetry.js'
import { buildRenderCapturePlan } from './render-capture-plan.js'
import { upsertCliRun } from './cli-run-tracker.js'
import { applyOverridesLayer } from './overrides-layer.js'
import { buildProductionManifest, probeMp4Specs, sha256Canonical, verifyProductionManifest } from './production-manifest.js'
import { acquireReelJob, transitionReelJob, releaseReelJobLock, deriveIdempotencyKey } from './reel-job-state-machine.js'

const BLOCKED_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function finiteNum(val, fallback) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function clamp(val, min, max) {
  const n = Number(val)
  if (n === Infinity) return max
  if (n === -Infinity) return min
  if (!Number.isFinite(n)) return min
  if (n < min) return min
  if (n > max) return max
  return n
}

function assertSafeDirInput(rawPath, label = 'outDir') {
  const s = String(rawPath ?? '').trim()
  if (!s) throw new Error(`${label} must be a non-empty string`)
  if (s.includes('\0')) throw new Error(`invalid null byte in ${label}`)
  if (BLOCKED_PROTO_KEYS.has(s)) throw new Error(`disallowed prototype key in ${label}`)
  const segments = s.split(/[\\/]/)
  if (segments.includes('..')) {
    throw new Error(`path traversal is not allowed in ${label}: ${s}`)
  }
  return s
}

function writeJsonAtomic(filePath, data, allowedRoot) {
  const safePath = assertSafeOutputPath(filePath, { allowedRoot })
  const tmpPath = `${safePath}.${process.pid}.${Date.now()}.tmp`
  try {
    writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf8')
    renameSync(tmpPath, safePath)
  } catch (err) {
    try { rmSync(tmpPath, { force: true }) } catch {}
    throw err
  }
  return safePath
}

function resolveRecipe(options) {
  if (options.recipe && typeof options.recipe === 'object' && !Array.isArray(options.recipe)) {
    const id = String(options.recipe.id || '').trim()
    if (!id || BLOCKED_PROTO_KEYS.has(id)) {
      throw new Error('recipe.id must be a valid non-empty string')
    }
    return options.recipe
  }
  const presetId = String(options.preset ?? '').trim()
  if (!presetId || BLOCKED_PROTO_KEYS.has(presetId)) {
    throw new Error('preset or recipe is required')
  }
  const recipes = listShowcaseRecipes()
  const found = recipes.find((r) => r.id === presetId)
  if (!found) {
    throw new Error(`unknown preset: ${presetId} (available: ${recipes.length})`)
  }
  return found
}

/**
 * Formats a concise one-screen Chinese scorecard for `produce-reel --format summary`.
 */
export function formatReelPipelineScorecard(result) {
  const g = result.antiPptGate || {}
  const t = result.tasteGate || {}
  const m = result.telemetry || {}
  const s = result.summary || {}
  const sfPct = Number.isFinite(Number(m.staticFrameRatio)) ? `${(Number(m.staticFrameRatio) * 100).toFixed(1)}%` : 'N/A'
  const gScore = Number.isFinite(Number(g.score)) ? `${Math.round(Number(g.score))}/100` : 'N/A'
  const tScore = Number.isFinite(Number(t.score)) ? `${Math.round(Number(t.score))}/100` : 'N/A'
  const lines = [
    `=== DSH 一键成片门禁流水线 (${s.preset || 'custom'}) ===`,
    `综合状态: ${result.ok ? 'PASS 放行' : 'BLOCKED 拦截'}${s.dryRun ? ' [dry-run]' : ''}`,
    `反 PPT 闸门 (antiPptGate): ${g.passed ? '通过' : '未通过'} · ${gScore}`,
    `去 AI 味审美 (tasteGate): ${t.passed ? '通过' : '未通过'} · ${tScore}`,
    `关键遥测: 采样 ${m.sampledFrames ?? 'N/A'} 帧 | 静帧 ${sfPct} | 镜头 ${m.shotCount ?? 'N/A'} | 相机均移 ${m.cameraDeltaAvg ?? 'N/A'} | 弧长 ${m.heroPathArcLen ?? 'N/A'} | 遮罩 ${m.maskTransitionsObserved ?? 'N/A'}`,
    `抓帧计划: ${s.width}x${s.height} @ ${s.fps}fps · ${s.durationSec}s (${result.capturePlan?.totalFrames ?? 'N/A'} 帧)${s.withAudio ? ' · 含节拍音频 (--with-audio)' : ''}`,
  ]
  if (result.stageHtmlPath) lines.push(`舞台文件: ${result.stageHtmlPath}`)
  if (result.capturePlanPath) lines.push(`抓取计划: ${result.capturePlanPath}`)
  if (Array.isArray(s.blockedBy) && s.blockedBy.length) {
    lines.push(`拦截闸门: ${s.blockedBy.join(', ')}`)
  }
  const issues = [
    ...(Array.isArray(g.violations) ? g.violations.map((v) => `[PPT违规] ${v}`) : []),
    ...(Array.isArray(t.violations) ? t.violations.map((v) => `[AI味违规] ${v}`) : []),
    ...(Array.isArray(t.warnings) ? t.warnings.map((w) => `[审美提醒] ${w}`) : []),
  ]
  if (issues.length) {
    lines.push('问题明细:')
    issues.slice(0, 6).forEach((x) => lines.push(`  - ${x}`))
  }
  if (Array.isArray(result.suggestions) && result.suggestions.length) {
    lines.push('修复建议:')
    result.suggestions.slice(0, 5).forEach((x) => lines.push(`  - ${x}`))
  }
  return lines.join('\n')
}

/**
 * Runs the 4-step deterministic reel pipeline.
 */
export async function runReelPipeline(options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const recipe = resolveRecipe(opts)
  const dryRun = opts.dryRun === true
  const strict = opts.strict === true
  const strictTaste = opts.strictTaste === true
  const baseWithAudio = opts.withAudio === true
  const baseFourthWall = opts.fourthWall === true
  const wantRender = opts.render === true
  const rawEngine = opts.engine !== undefined && opts.engine !== null && opts.engine !== ''
    ? String(opts.engine).trim().toLowerCase()
    : 'auto'
  if (!ALLOWED_ENGINES.has(rawEngine)) {
    throw new Error(`invalid engine: ${rawEngine} (allowed: auto, playwright, cdp)`)
  }
  const rawMp4 = opts.mp4 !== undefined && opts.mp4 !== null && opts.mp4 !== ''
    ? assertSafeDirInput(opts.mp4, 'mp4')
    : 'render.mp4'
  if (rawMp4.startsWith('-') || !/\.mp4$/i.test(rawMp4)) {
    throw new Error(`invalid mp4 filename: ${rawMp4} (must end with .mp4)`)
  }

  const rawGeneratedSpec = {
    durationSec: clamp(finiteNum(opts.durationSec, 8), 0.5, 300),
    fps: Math.round(clamp(finiteNum(opts.fps, 30), 1, 120)),
    width: Math.round(clamp(finiteNum(opts.width, 1280), 64, 7680)),
    height: Math.round(clamp(finiteNum(opts.height, 720), 64, 4320)),
    motionProfile: opts.motionProfile !== undefined && opts.motionProfile !== null && opts.motionProfile !== ''
      ? String(opts.motionProfile)
      : undefined,
    textureStyle: opts.textureStyle !== undefined && opts.textureStyle !== null && opts.textureStyle !== ''
      ? String(opts.textureStyle).trim()
      : undefined,
    fourthWall: baseFourthWall,
    withAudio: baseWithAudio,
    layers: opts.layers,
  }
  const overridesResult = opts.overrides && typeof opts.overrides === 'object'
    ? applyOverridesLayer(rawGeneratedSpec, opts.overrides)
    : { spec: rawGeneratedSpec, appliedKeys: [], ignoredKeys: [], protectedFields: [] }
  const effSpec = overridesResult.spec

  const durationSec = clamp(finiteNum(effSpec.durationSec, 8), 0.5, 300)
  const fps = Math.round(clamp(finiteNum(effSpec.fps, 30), 1, 120))
  const auditFps = clamp(finiteNum(opts.auditFps, 10), 2, 60)
  const width = Math.round(clamp(finiteNum(effSpec.width, 1280), 64, 7680))
  const height = Math.round(clamp(finiteNum(effSpec.height, 720), 64, 4320))
  const motionProfile = effSpec.motionProfile !== undefined && effSpec.motionProfile !== null && effSpec.motionProfile !== ''
    ? assertValidMotionProfile(String(effSpec.motionProfile))
    : undefined
  const textureStyle = effSpec.textureStyle !== undefined && effSpec.textureStyle !== null && effSpec.textureStyle !== ''
    ? String(effSpec.textureStyle).trim()
    : undefined
  const fourthWall = effSpec.fourthWall === true
  const withAudio = effSpec.withAudio === true
  const layers = effSpec.layers !== undefined ? sanitizeLayerBindings(effSpec.layers) : undefined

  const rawOutDir = opts.outDir !== undefined && opts.outDir !== null && opts.outDir !== ''
    ? assertSafeDirInput(opts.outDir, 'outDir')
    : `reel-${recipe.id.replace(/[^A-Za-z0-9._-]/g, '_')}`
  const allowedRoot = opts.allowedRoot !== undefined && opts.allowedRoot !== null
    ? resolve(assertSafeDirInput(opts.allowedRoot, 'allowedRoot'))
    : process.cwd()
  const resolvedOutDir = assertSafeOutputPath(rawOutDir, { allowedRoot })

  // Step 1: Build stage HTML
  const html = buildScaffoldStageHtml(recipe, {
    durationSec,
    motionProfile,
    textureStyle,
    layers,
    fourthWall,
  })

  // Step 2: Real frame sampling + anti-PPT + anti-AI-slop gates
  const audit = auditStageMotionTelemetry(html, {
    fps: auditFps,
    durationSec,
    strict: strictTaste,
  })

  const antiPptGate = {
    status: audit.gate.passed ? 'passed' : 'failed',
    passed: Boolean(audit.gate.passed),
    score: audit.gate.score,
    violations: audit.gate.violations || [],
    warnings: audit.gate.warnings || [],
  }
  const tasteGate = {
    status: audit.tasteGate.passed ? 'passed' : 'failed',
    passed: Boolean(audit.tasteGate.passed),
    score: audit.tasteGate.score,
    violations: audit.tasteGate.violations || [],
    warnings: audit.tasteGate.warnings || [],
  }

  const blockedBy = []
  if (strict && !antiPptGate.passed) blockedBy.push('antiPptGate')
  if (strictTaste && tasteGate.violations.length > 0) blockedBy.push('tasteGate')

  const passed = antiPptGate.passed && tasteGate.passed
  const ok = blockedBy.length === 0

  const suggestions = []
  if (!antiPptGate.passed) {
    if ((audit.telemetry.boundLayerCount || 0) < 1) {
      suggestions.push('请通过 --layers 绑定至少 1 层真实抠图/素材路径后再以 --strict 执行。')
    }
    if (Array.isArray(audit.telemetry.placeholderMatches) && audit.telemetry.placeholderMatches.length > 0) {
      suggestions.push('移除舞台中的占位文字（如 VIDEO PLACEHOLDER）并替换为真实素材。')
    }
  }
  if (Array.isArray(audit.tasteGate.suggestions)) {
    suggestions.push(...audit.tasteGate.suggestions)
  }

  // Step 3: Build deterministic capture plan (shell-free ffmpegArgs + CDP hint)
  const capturePlan = {
    ...buildRenderCapturePlan({
      durationSec,
      fps,
      width,
      height,
      motionProfile: motionProfile || undefined,
      preset: recipe.id,
      stageFile: 'stage.html',
      outputPath: 'render.mp4',
    }),
    withAudio,
    captureCommand: [
      'node',
      'scripts/capture-stage-frames.mjs',
      '--engine', 'auto',
      '--stage', 'stage.html',
      '--out-dir', 'frames',
      '--mp4', 'render.mp4',
      ...(withAudio ? ['--with-audio'] : []),
    ],
  }

  // Step 4: Write files & record run receipt (unless dryRun)
  let stageHtmlPath = null
  let capturePlanPath = null
  const runId = String(opts.runId || `reel-${recipe.id.replace(/[^A-Za-z0-9._-]/g, '').slice(0, 24)}-${Date.now()}`)
  const dataRoot = opts.dataRoot !== undefined ? resolve(String(opts.dataRoot)) : join(homedir(), '.dsh', 'creative-orchestrator')

  const receiptEntry = {
    id: runId,
    command: 'produce-reel',
    status: ok ? 'completed' : 'failed',
    stage: ok ? 'pipeline-complete' : `blocked-by:${blockedBy.join(',')}`,
    percent: ok ? 100 : 80,
    usedPresets: [recipe.id],
    usedTransitions: audit.telemetry.usedTransitions || [],
    appliedOverrides: overridesResult.appliedKeys,
    antiPptGate,
    tasteGate,
    stageTelemetry: {
      sampledFrames: audit.telemetry.sampledFrames,
      staticFrameRatio: audit.telemetry.staticFrameRatio,
      cameraDeltaAvg: audit.telemetry.cameraDeltaAvg,
      heroPathArcLen: audit.telemetry.heroPathArcLen,
      maskTransitionsObserved: audit.telemetry.maskTransitionsObserved,
    },
  }

  const captureScript = opts.captureScript ? resolve(String(opts.captureScript)) : DEFAULT_CAPTURE_SCRIPT
  const mp4TargetPath = join(resolvedOutDir, rawMp4)
  const renderArgs = [
    captureScript,
    '--engine', rawEngine,
    '--stage', stageHtmlPath || join(resolvedOutDir, 'stage.html'),
    '--plan', capturePlanPath || join(resolvedOutDir, 'capture-plan.json'),
    '--out-dir', join(resolvedOutDir, 'frames'),
    '--mp4', mp4TargetPath,
    ...(withAudio ? ['--with-audio'] : []),
  ]

  let rendered = false
  let renderedMp4 = null
  let mp4Bytes = 0
  let renderError = null
  let exitCode = ok ? 0 : 2
  let runReceipt = receiptEntry
  let job = null
  let jobPath = null
  let jobKey = null
  const jobStoreDir = opts.jobStoreDir ? String(opts.jobStoreDir).trim() : null

  if (!dryRun) {
    if (jobStoreDir) {
      jobKey = deriveIdempotencyKey({
        key: opts.idempotencyKey,
        stageHash: sha256Canonical(html),
        configHash: sha256Canonical({ preset: recipe.id, durationSec, fps, width, height, motionProfile: motionProfile || null, textureStyle: textureStyle || null, fourthWall, withAudio }),
      })
      const acq = acquireReelJob(jobStoreDir, { idempotencyKey: jobKey, mp4Path: mp4TargetPath })
      if (!acq.acquired) {
        return {
          ok: false,
          passed,
          dryRun,
          strict,
          strictTaste,
          exitCode: 2,
          rendered: false,
          renderedMp4: null,
          mp4Bytes: 0,
          engine: rawEngine,
          blockedReason: acq.reason,
          job: acq.job,
          jobPath: acq.jobPath,
          summary: { preset: recipe.id, blockedBy: [acq.reason] },
        }
      }
      job = acq.job
      jobPath = acq.jobPath
      job = transitionReelJob(jobStoreDir, jobKey, 'STAGING')
    }

    try {
      mkdirSync(resolvedOutDir, { recursive: true })
      stageHtmlPath = writeScaffoldStageFile(join(rawOutDir, 'stage.html'), html, { allowedRoot })
      capturePlanPath = writeJsonAtomic(join(rawOutDir, 'capture-plan.json'), capturePlan, allowedRoot)
      receiptEntry.outPath = stageHtmlPath

      if (jobStoreDir && jobKey) {
        job = transitionReelJob(jobStoreDir, jobKey, 'SAMPLING')
        if (!ok) {
          job = transitionReelJob(jobStoreDir, jobKey, 'FAILED', { error: `blocked by gate(s): ${blockedBy.join(', ')}` })
        } else {
          job = transitionReelJob(jobStoreDir, jobKey, 'GATE_PASSED')
          job = transitionReelJob(jobStoreDir, jobKey, 'CAPTURE_READY')
        }
      }

      if (wantRender) {
        if (!ok) {
          renderError = `render blocked by gate(s): ${blockedBy.join(', ')}`
          exitCode = 2
        } else {
          if (jobStoreDir && jobKey) {
            job = transitionReelJob(jobStoreDir, jobKey, 'RENDERING', { mp4Path: mp4TargetPath })
          }
          const finalRenderArgs = [
            captureScript,
            '--engine', rawEngine,
            '--stage', stageHtmlPath,
            '--plan', capturePlanPath,
            '--out-dir', join(resolvedOutDir, 'frames'),
            '--mp4', mp4TargetPath,
            ...(withAudio ? ['--with-audio'] : []),
          ]
          try {
            const runExec = typeof opts.execRunner === 'function' ? opts.execRunner : execFileSync
            runExec(process.execPath, finalRenderArgs, { encoding: 'utf8', timeout: 180000 })
            if (existsSync(mp4TargetPath)) {
              const st = statSync(mp4TargetPath)
              if (st.size > 0) {
                rendered = true
                renderedMp4 = mp4TargetPath
                mp4Bytes = st.size
                receiptEntry.outPath = mp4TargetPath
                receiptEntry.renderedMp4 = mp4TargetPath
                receiptEntry.mp4Bytes = mp4Bytes
                if (jobStoreDir && jobKey) {
                  job = transitionReelJob(jobStoreDir, jobKey, 'VERIFYING', { mp4Path: mp4TargetPath })
                }
              } else {
                renderError = 'capture script exited 0 but output MP4 is empty'
                exitCode = 2
                if (jobStoreDir && jobKey) job = transitionReelJob(jobStoreDir, jobKey, 'FAILED', { error: renderError })
              }
            } else {
              renderError = 'capture script exited 0 but output MP4 does not exist'
              exitCode = 2
              if (jobStoreDir && jobKey) job = transitionReelJob(jobStoreDir, jobKey, 'FAILED', { error: renderError })
            }
          } catch (err) {
            renderError = String(err?.stderr || err?.message || err).trim().slice(0, 400)
            exitCode = 2
            if (jobStoreDir && jobKey) job = transitionReelJob(jobStoreDir, jobKey, 'FAILED', { error: renderError })
          }
        }
      }

      runReceipt = await upsertCliRun(dataRoot, receiptEntry)
    } finally {
      if (jobStoreDir && jobKey) {
        releaseReelJobLock(jobStoreDir, jobKey)
      }
    }
  } else if (wantRender && !ok) {
    renderError = `render blocked by gate(s): ${blockedBy.join(', ')}`
    exitCode = 2
  }

  const manifestConfig = {
    preset: recipe.id,
    durationSec,
    fps,
    width,
    height,
    motionProfile: motionProfile || null,
    textureStyle: textureStyle || null,
    fourthWall,
    withAudio,
  }
  const mp4Probe = rendered && renderedMp4 ? probeMp4Specs(renderedMp4) : null
  const manifest = buildProductionManifest({
    stageHtml: html,
    config: manifestConfig,
    capturePlan,
    telemetry: audit.telemetry,
    antiPptGate,
    tasteGate,
    determinism: opts.determinism,
    mp4Path: rendered ? renderedMp4 : null,
    mp4Bytes: rendered ? mp4Bytes : null,
    mp4Probe,
    expected: { width, height, fps, durationSec, requireAudio: withAudio },
  })
  let manifestPath = null
  if (!dryRun) {
    manifestPath = writeJsonAtomic(join(rawOutDir, 'production-manifest.json'), manifest, allowedRoot)
    if (jobStoreDir && jobKey && job && job.state === 'VERIFYING') {
      const verdict = verifyProductionManifest(manifest)
      if (verdict.committed && verdict.status === 'COMMITTED') {
        job = transitionReelJob(jobStoreDir, jobKey, 'COMMITTED', { manifestPath, mp4Path: renderedMp4 })
      } else {
        job = transitionReelJob(jobStoreDir, jobKey, 'FAILED', { manifestPath, error: `manifest not COMMITTED (${verdict.status})` })
      }
    }
  }

  const finalOk = ok && !(wantRender && !dryRun && !rendered)
  if (!finalOk && exitCode === 0) exitCode = 2

  return {
    ok: finalOk,
    passed,
    dryRun,
    strict,
    strictTaste,
    exitCode,
    rendered,
    renderedMp4,
    mp4Bytes,
    engine: rawEngine,
    ...(renderError ? { renderError } : {}),
    renderCommand: [process.execPath, ...renderArgs],
    stageHtmlPath,
    capturePlanPath,
    manifestPath,
    manifest,
    ...(job ? { job, jobPath } : {}),
    appliedOverrides: overridesResult.appliedKeys,
    ignoredOverrides: overridesResult.ignoredKeys,
    protectedOverrideFields: overridesResult.protectedFields,
    summary: {
      preset: recipe.id,
      motionProfile: motionProfile || null,
      textureStyle: textureStyle || null,
      fourthWall,
      withAudio,
      renderRequested: wantRender,
      rendered,
      engine: rawEngine,
      durationSec,
      fps,
      width,
      height,
      dryRun,
      blockedBy,
    },
    antiPptGate,
    tasteGate,
    telemetry: audit.telemetry,
    suggestions,
    capturePlan,
    runReceipt,
  }
}
