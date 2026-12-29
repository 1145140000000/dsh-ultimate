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

import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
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
  const withAudio = opts.withAudio === true
  const fourthWall = opts.fourthWall === true

  const durationSec = clamp(finiteNum(opts.durationSec, 8), 0.5, 300)
  const fps = Math.round(clamp(finiteNum(opts.fps, 30), 1, 120))
  const auditFps = clamp(finiteNum(opts.auditFps, 10), 2, 60)
  const width = Math.round(clamp(finiteNum(opts.width, 1280), 64, 7680))
  const height = Math.round(clamp(finiteNum(opts.height, 720), 64, 4320))
  const motionProfile = opts.motionProfile !== undefined && opts.motionProfile !== null && opts.motionProfile !== ''
    ? assertValidMotionProfile(String(opts.motionProfile))
    : undefined
  const textureStyle = opts.textureStyle !== undefined && opts.textureStyle !== null && opts.textureStyle !== ''
    ? String(opts.textureStyle).trim()
    : undefined
  const layers = opts.layers !== undefined ? sanitizeLayerBindings(opts.layers) : undefined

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

  let runReceipt = receiptEntry
  if (!dryRun) {
    mkdirSync(resolvedOutDir, { recursive: true })
    stageHtmlPath = writeScaffoldStageFile(join(rawOutDir, 'stage.html'), html, { allowedRoot })
    capturePlanPath = writeJsonAtomic(join(rawOutDir, 'capture-plan.json'), capturePlan, allowedRoot)
    receiptEntry.outPath = stageHtmlPath
    runReceipt = await upsertCliRun(dataRoot, receiptEntry)
  }

  return {
    ok,
    passed,
    dryRun,
    strict,
    strictTaste,
    stageHtmlPath,
    capturePlanPath,
    summary: {
      preset: recipe.id,
      motionProfile: motionProfile || null,
      textureStyle: textureStyle || null,
      fourthWall,
      withAudio,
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
