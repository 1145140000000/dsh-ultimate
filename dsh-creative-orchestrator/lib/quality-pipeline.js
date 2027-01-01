/**
 * Phase 55 — Unified Quality Pipeline (`quality-pipeline.js`).
 *
 * Single canonical orchestrator unifying all preflight & pixel-level gates:
 * 1. UI Reference Gate (`ui-reference-gate.js`)
 * 2. Modern 3D Title Gate (`title-3d-quality-gate.js`)
 * 3. Pre-Render Research Brief Gate (`research-brief-gate.js`)
 * 4. Hardened Source Heuristic Audit (`render-source-audit.js`)
 * 5. Pure JS RGBA / PNG Pixel Frame Audit (`frame-pixel-audit.js`)
 */

import { resolvePipelineMode, PIPELINE_MODES } from './pipeline-mode.js'
import { verifyUiReferenceManifest } from './ui-reference-gate.js'
import { audit3dTitleDesign, selectRecommended3dTitlePreset } from './title-3d-quality-gate.js'
import { verifyResearchBrief, suggestReferenceRepos } from './research-brief-gate.js'
import { auditRenderSources, stripSourceComments } from './render-source-audit.js'
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { auditFrameRgba, auditPngBuffer, auditFrameSequenceBuffers, auditVideoFileFrames, auditCutoutPngAlpha } from './frame-pixel-audit.js'
import {
  auditCreativeContinuityAndReadability,
  auditProductionReadinessAndSpacing,
} from '../modules/svg-motion/quality-gate.js'

const R2_CONTINUITY_STYLES = new Set([
  'white-cutout-mv',
  'acid-gothic-editorial',
  'frame-portal-museum',
  'cyber-astrolabe-gothic',
])
const R2_CONTINUITY_RHYTHMS = new Set(['tactile-montage-72', 'anchor-flow-30'])
const R2_CONTINUITY_TRANSITIONS = new Set([
  'aeAnchorMatchCut',
  'aeContourLineToMask',
  'aeMosaicBlockShatter',
])
const R3_READINESS_STYLES = new Set([
  'pastel-scrapbook-amv',
  'noir-magenta-lyric',
  'canvas-meta-editor',
])

const PLACEHOLDER_ASSET_RE = /(?:placeholder|lorem|dummy|sample[-_]?blank|via\.placeholder\.com|dummyimage\.com|example\.com\/fake)/i
const REAL_3D_SIGNAL_RE = /\b(?:THREE|WebGLRenderer|webgl2?|ShaderMaterial|ExtrudeGeometry|PerspectiveCamera)\b|preserve-3d|translateZ\s*\(|rotate[XY]\s*\(/i
const CUTOUT_ALPHA_SIGNAL_RE = /(?:alpha|cutout|matte|mask-image|clip-path|clipPath|data:image\/png|remove[-_]?bg|transparent|抠像|透明通道|foreground)/i

function isInsideDir(baseDir, candidate) {
  const rel = relative(baseDir, candidate)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

function loadSafeLocalScripts(htmlText, baseDir) {
  const loaded = []
  if (!baseDir || typeof baseDir !== 'string' || !existsSync(baseDir)) return loaded
  let canonicalBase
  try { canonicalBase = realpathSync(baseDir) } catch { return loaded }
  const scriptSrcRe = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi
  let m
  while ((m = scriptSrcRe.exec(htmlText)) !== null && loaded.length < 6) {
    const rawRef = String(m[1] || '').trim()
    if (!rawRef || /^(?:https?:|data:|blob:|\/\/)/i.test(rawRef)) continue
    const cleanRef = rawRef.split(/[?#]/)[0]
    if (!/\.(?:js|mjs|cjs)$/i.test(cleanRef)) continue
    const candidate = resolve(canonicalBase, cleanRef)
    if (!isInsideDir(canonicalBase, candidate)) continue
    try {
      const real = realpathSync(candidate)
      if (!isInsideDir(canonicalBase, real)) continue
      const st = statSync(real)
      if (!st.isFile() || st.size > 512 * 1024) continue
      loaded.push({ ref: rawRef, path: real, source: readFileSync(real, 'utf8') })
    } catch { /* unreadable optional script */ }
  }
  return loaded
}

export function auditClaimsAgainstSource({ project = {}, segment = null } = {}) {
  const htmlSources = [
    project?.html,
    project?.htmlSource,
    project?.document,
    segment?.html,
    segment?.htmlSource,
    segment?.document,
  ].filter(v => typeof v === 'string' && v.trim().length > 0)

  const htmlFilePath = project?.htmlPath || segment?.htmlPath || null
  const baseDir = project?.sourceDir || segment?.sourceDir || (htmlFilePath && typeof htmlFilePath === 'string' ? dirname(resolve(htmlFilePath)) : null)

  // Strip comments before checking signals so commented-out THREE/WebGL/mask keywords cannot spoof the gate
  const rawCombined = htmlSources.join('\n')
  const externalScripts = rawCombined && baseDir ? loadSafeLocalScripts(rawCombined, baseDir) : []
  const strippedSources = [
    ...htmlSources.map(stripSourceComments),
    ...externalScripts.map(s => stripSourceComments(s.source)),
  ]
  const combinedSource = strippedSources.join('\n')
  const hasSource = htmlSources.length > 0 || externalScripts.length > 0
  const issues = []

  const claims3d = Boolean(
    project?.title3dSpec ||
    segment?.title3dSpec ||
    project?.has3d === true ||
    segment?.has3d === true ||
    project?.requireReal3d === true ||
    segment?.requireReal3d === true
  )
  const claimsCutout = Boolean(
    project?.requireCutoutSubjects === true ||
    segment?.requireCutoutSubjects === true ||
    project?.behindSubject === true ||
    segment?.behindSubject === true ||
    project?.styleId === 'white-cutout-mv' ||
    segment?.styleId === 'white-cutout-mv'
  )

  if (hasSource) {
    if (claims3d && !REAL_3D_SIGNAL_RE.test(combinedSource)) {
      issues.push({
        code: 'CLAIM_SOURCE_MISMATCH_3D',
        severity: 'high',
        message: '声明了真 3D 场景/标题，但剥离注释后的实际 HTML/JS 源码（含同目录本地脚本）中未检测到 Three.js/WebGL 或 CSS 3D 透视变换证据。',
      })
    }
    if (claimsCutout && !CUTOUT_ALPHA_SIGNAL_RE.test(combinedSource)) {
      issues.push({
        code: 'CLAIM_SOURCE_MISMATCH_CUTOUT',
        severity: 'high',
        message: '声明了主体抠像/字在主体后效果，但剥离注释后的实际源码（含同目录本地脚本）中未检测到 alpha/matte/mask-image/clip-path/透明 PNG 证据。',
      })
    }
  }

  // Asset / cutout source hard preflight (prevents blank/placeholder/un-cutout assets slipping into 3D workflows)
  const rawAssets = [
    ...(Array.isArray(project?.assets) ? project.assets : []),
    ...(Array.isArray(segment?.assets) ? segment.assets : []),
    ...(Array.isArray(project?.mediaSources) ? project.mediaSources : []),
    ...(Array.isArray(segment?.mediaSources) ? segment.mediaSources : []),
  ]
  const assetAlphaAudits = []
  for (let i = 0; i < rawAssets.length; i++) {
    const a = rawAssets[i]
    const urlOrPath = typeof a === 'string' ? a : String(a?.url || a?.path || a?.src || '')
    const blocked = typeof a === 'object' && a !== null && (a.blocked === true || a.status === 'blocked' || a.status === '403' || a.status === '404')
    if (blocked) {
      issues.push({
        code: 'ASSET_SOURCE_BLOCKED',
        severity: 'high',
        message: `素材[${i}] 已被拦截或不可用 (${urlOrPath || 'unknown'})，禁止静默降级为白模/贴纸继续渲染。`,
      })
    } else if (urlOrPath && PLACEHOLDER_ASSET_RE.test(urlOrPath)) {
      issues.push({
        code: 'ASSET_SOURCE_PLACEHOLDER',
        severity: 'high',
        message: `素材[${i}] 疑似占位图/假素材 (${urlOrPath})，请先获取实景或网络高清素材。`,
      })
    }
    if (typeof a === 'object' && a !== null && a.role === 'subject' && claimsCutout && a.hasAlpha === false && a.cutoutVerified !== true) {
      issues.push({
        code: 'SUBJECT_CUTOUT_MISSING_ALPHA',
        severity: 'high',
        message: `主体素材[${i}] (${urlOrPath || a.id || 'subject'}) 未通过抠像透明通道校验 (hasAlpha=false)。`,
      })
    }
    // Real pixel-level PNG Alpha audit when a cutout subject provides a real local PNG file or buffer
    const shouldAuditAlpha = typeof a === 'object' && a !== null && (a.checkCutoutAlpha === true || (a.role === 'subject' && claimsCutout))
    if (shouldAuditAlpha) {
      const hasPngBuf = Buffer.isBuffer(a.pngBuffer)
      const localPngPath = !hasPngBuf && a.path && typeof a.path === 'string' && /\.png$/i.test(a.path) && existsSync(a.path) ? a.path : null
      if (hasPngBuf || localPngPath) {
        const alphaRes = auditCutoutPngAlpha(hasPngBuf ? a.pngBuffer : localPngPath)
        assetAlphaAudits.push({ index: i, id: a.id || localPngPath || `asset_${i}`, ...alphaRes })
        for (const ai of alphaRes.issues || []) {
          issues.push({ code: ai.code, severity: ai.severity, message: `主体素材[${i}]: ${ai.message}` })
        }
      }
    }
  }

  return {
    ok: !issues.some(i => i.severity === 'high'),
    sourceScanned: hasSource,
    externalScriptsLoaded: externalScripts.map(s => s.ref),
    assetsChecked: rawAssets.length,
    assetAlphaAudits,
    claimsChecked: { claims3d, claimsCutout },
    issues,
  }
}

export function runPreflightQualityPipeline({
  project = {},
  segment = null,
  pipelineMode = undefined,
} = {}) {
  const mode = resolvePipelineMode(pipelineMode ?? project?.pipelineMode ?? segment?.pipelineMode)
  const blocking = mode === PIPELINE_MODES.GUIDED
  const errors = []
  const warnings = []
  const checks = {}

  const isDraftOrPrevisInput =
    project?.qualityProfile === 'draft' ||
    project?.qualityProfile === 'previs' ||
    segment?.readinessMode === 'draft' ||
    segment?.readinessMode === 'previs' ||
    project?.readinessMode === 'draft' ||
    project?.readinessMode === 'previs'
  const strictOrProductionInput = project?.qualityProfile === 'strict' || project?.qualityProfile === 'production'
  const hasProjectInput = Boolean(project && typeof project === 'object' && Object.keys(project).length > 0)
  const hasSegmentInput = Boolean(segment && typeof segment === 'object' && Object.keys(segment).length > 0)
  if (!hasProjectInput && !hasSegmentInput) {
    const msg = '[MISSING_PROJECT_INPUT] 缺少有效的 project 或 segment 输入（guided/strict/production 模式拒绝空输入静默通过）。'
    checks.projectInput = { ok: false, status: 'fail', code: 'MISSING_PROJECT_INPUT' }
    if ((blocking && !isDraftOrPrevisInput) || strictOrProductionInput) {
      errors.push(msg)
    } else {
      warnings.push(msg)
    }
  }

  const promptText = project?.promptText ?? segment?.promptText ?? ''
  const uiReferences = project?.uiReferences ?? segment?.uiReferences
  if (promptText || Array.isArray(uiReferences)) {
    const uiRes = verifyUiReferenceManifest({
      promptText,
      references: uiReferences || [],
      allowHanddrawnFallback: Boolean(project?.allowHanddrawnFallback),
    })
    checks.uiReference = uiRes
    if (!uiRes.ok) {
      for (const issue of uiRes.issues) {
        const line = `[${issue.code}] ${issue.message}`
        ;(blocking ? errors : warnings).push(line)
      }
    }
  }

  const title3dSpec = project?.title3dSpec ?? segment?.title3dSpec
  if (title3dSpec && typeof title3dSpec === 'object') {
    const titleRes = audit3dTitleDesign(title3dSpec)
    checks.title3d = titleRes
    if (!titleRes.ok) {
      for (const issue of titleRes.issues) {
        const line = `[${issue.code}] ${issue.message}`
        ;(blocking ? errors : warnings).push(line)
      }
    }
  }

  const needBrief = project?.requireResearchBrief === true ||
    segment?.requireResearchBrief === true ||
    project?.researchBrief !== undefined ||
    segment?.researchBrief !== undefined
  if (needBrief) {
    const briefRes = verifyResearchBrief(project?.researchBrief ?? segment?.researchBrief)
    checks.researchBrief = briefRes
    if (!briefRes.ok) {
      for (const issue of briefRes.issues) {
        const line = `[${issue.code}] ${issue.message}`
        ;(blocking ? errors : warnings).push(line)
      }
    }
  }

  const sourceRes = auditRenderSources(segment, project)
  checks.renderSource = sourceRes
  if (!sourceRes.ok) {
    for (const f of sourceRes.findings.filter(x => x.severity === 'high')) {
      const line = `[SOURCE:${f.ruleId}] ${f.message}`
      ;(blocking ? errors : warnings).push(line)
    }
  }

  const crossRes = auditClaimsAgainstSource({ project, segment })
  checks.claimSourceCrossCheck = crossRes
  for (const issue of crossRes.issues) {
    const line = `[${issue.code}] ${issue.message}`
    if (issue.severity === 'high' && blocking) errors.push(line)
    else warnings.push(line)
  }

  const styleId = project?.styleId ?? segment?.styleId ?? null
  const rhythmId = project?.rhythmId ?? segment?.rhythmId ?? null
  const transitionId = project?.transitionId ?? segment?.transitionId ?? null
  const transitions = project?.transitions ?? segment?.transitions ?? []
  const isDraftOrPrevis = isDraftOrPrevisInput
  const strictOrProduction = strictOrProductionInput
  const failOnUnmeasured = (blocking && !isDraftOrPrevis) || strictOrProduction
  const evidence = project?.evidence ?? segment?.evidence ?? null

  const shouldRunR2Gate =
    strictOrProduction ||
    R2_CONTINUITY_STYLES.has(styleId) ||
    R2_CONTINUITY_RHYTHMS.has(rhythmId) ||
    R2_CONTINUITY_TRANSITIONS.has(transitionId) ||
    Boolean(project?.behindSubject ?? segment?.behindSubject) ||
    Array.isArray(project?.anchorTransitions ?? segment?.anchorTransitions) ||
    Array.isArray(project?.accentColors ?? segment?.accentColors)

  if (shouldRunR2Gate) {
    const r2Res = auditCreativeContinuityAndReadability({
      styleId,
      rhythmId,
      transitionId,
      transitions,
      anchorTransitions: project?.anchorTransitions ?? segment?.anchorTransitions ?? [],
      accentColors: project?.accentColors ?? segment?.accentColors ?? [],
      multicolor: Boolean(project?.multicolor ?? segment?.multicolor),
      heroTextVisibleRatio: project?.heroTextVisibleRatio ?? segment?.heroTextVisibleRatio ?? null,
      behindSubject: Boolean(project?.behindSubject ?? segment?.behindSubject),
      shotCount: project?.shotCount ?? segment?.shotCount ?? null,
      strict: failOnUnmeasured,
      evidence,
    })
    checks.creativeContinuity = r2Res
    if (!r2Res.ok) {
      for (const issue of r2Res.issues) {
        const line = `[${issue.code}] ${issue.message}`
        ;(blocking ? errors : warnings).push(line)
      }
    }
  }

  const candidateTexts = [
    ...(Array.isArray(project?.texts) ? project.texts : []),
    ...(Array.isArray(segment?.texts) ? segment.texts : []),
    ...(project?.title ? [project.title] : []),
    ...(segment?.title ? [segment.title] : []),
  ]
  const fpsValue = project?.fps ?? segment?.fps ?? null
  const readinessMode = project?.readinessMode ?? segment?.readinessMode ?? 'final'
  const enforceCinematicFps = strictOrProduction || R3_READINESS_STYLES.has(styleId) || rhythmId === 'cinema-trailer-95'
  const shouldRunR3Gate =
    enforceCinematicFps ||
    candidateTexts.length > 0

  if (shouldRunR3Gate) {
    const r3Res = auditProductionReadinessAndSpacing({
      mode: readinessMode,
      styleId,
      rhythmId,
      texts: candidateTexts,
      shotColorWorlds: project?.shotColorWorlds ?? segment?.shotColorWorlds ?? [],
      heroTextBoxes: project?.heroTextBoxes ?? segment?.heroTextBoxes ?? [],
      obstructionBoxes: project?.obstructionBoxes ?? segment?.obstructionBoxes ?? [],
      minNegativeSpacePadPx: project?.minNegativeSpacePadPx ?? segment?.minNegativeSpacePadPx ?? 12,
      fps: enforceCinematicFps ? fpsValue : null,
      strict: failOnUnmeasured,
      evidence,
    })
    checks.productionReadiness = r3Res
    if (!r3Res.ok) {
      for (const issue of r3Res.issues) {
        const line = `[${issue.code}] ${issue.message}`
        ;(blocking ? errors : warnings).push(line)
      }
    }
  }

  const recommended3dPreset = promptText
    ? selectRecommended3dTitlePreset({ topic: promptText })
    : null
  const suggestedRepos = promptText
    ? suggestReferenceRepos(promptText, { limit: 3 })
    : []

  return {
    ok: errors.length === 0,
    mode,
    blocking,
    errors,
    warnings,
    checks,
    recommended3dPreset,
    suggestedRepos,
  }
}

export function auditRenderedFrame({ pngBuffer = null, rgba = null, width = 0, height = 0, ...options } = {}) {
  if (pngBuffer) return auditPngBuffer(pngBuffer, options)
  return auditFrameRgba({ width, height, rgba, ...options })
}

export {
  verifyUiReferenceManifest,
  audit3dTitleDesign,
  selectRecommended3dTitlePreset,
  verifyResearchBrief,
  suggestReferenceRepos,
  auditRenderSources,
  auditFrameRgba,
  auditPngBuffer,
  auditFrameSequenceBuffers,
  auditCreativeContinuityAndReadability,
  auditProductionReadinessAndSpacing,
}

export { auditVideoFileFrames, auditCutoutPngAlpha }
