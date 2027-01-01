import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash as _praCreateHash } from 'node:crypto'
import { renderOverlapContactSheet } from './sequence-composer.js'
import { TRUST_LEVELS, isTrustedEvidence, wrapEvidence } from './evidence-trust.js'
import { _sealRuntimeEvidence } from './internal/evidence-seal.js'
import { sanitizeNumber } from './core/spec-engine.js'
import {
  auditAestheticAntiPatterns,
  evaluateSoftMotionDiagnostics,
  verifyContactSheetEvidence,
} from './phase44-anti-slop.js'
/**
 * Pre-Render 2-Second Visual Audit Gate (Optimization #1).
 *
 * Audits HTML/SVG `window.renderFrame(t)` scenes BEFORE spending 1080p full-length
 * render budget:
 * - Static structural & WCAG relative-luminance contrast check (with alpha compositing)
 * - Safe-area & pairwise bounding-box occlusion check (title vs pop-out & foreground layers)
 * - Motion entropy & static/near-static dead-frame detection
 * - Deterministic fixSuggestions with coordinate deltas
 */

const clamp = (v, lo, hi) => sanitizeNumber(v, { fallback: lo, min: lo, max: hi })

export function parseHexRgb(hex) {
  const raw = String(hex || '').trim()
  const rgbMatch = raw.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)$/i)
  if (rgbMatch) {
    return [
      clamp(Math.round(Number(rgbMatch[1])), 0, 255),
      clamp(Math.round(Number(rgbMatch[2])), 0, 255),
      clamp(Math.round(Number(rgbMatch[3])), 0, 255),
    ]
  }
  const s = raw.replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(s)) {
    return [parseInt(s[0] + s[0], 16), parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16)]
  }
  if (/^[0-9a-f]{6}$/i.test(s)) {
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]
  }
  if (/^[0-9a-f]{8}$/i.test(s)) {
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]
  }
  return null
}

function parseColorRgba(color) {
  const raw = String(color || '').trim()
  const rgbaMatch = raw.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)$/i)
  if (rgbaMatch) {
    const a = rgbaMatch[4] === undefined ? 1 : clamp(Number(rgbaMatch[4]), 0, 1)
    return [
      clamp(Math.round(Number(rgbaMatch[1])), 0, 255),
      clamp(Math.round(Number(rgbaMatch[2])), 0, 255),
      clamp(Math.round(Number(rgbaMatch[3])), 0, 255),
      a,
    ]
  }
  const s = raw.replace(/^#/, '')
  if (/^[0-9a-f]{8}$/i.test(s)) {
    return [
      parseInt(s.slice(0, 2), 16),
      parseInt(s.slice(2, 4), 16),
      parseInt(s.slice(4, 6), 16),
      Number((parseInt(s.slice(6, 8), 16) / 255).toFixed(4)),
    ]
  }
  const rgb = parseHexRgb(raw)
  return rgb ? [rgb[0], rgb[1], rgb[2], 1] : null
}

function compositeOver(fgRgba, bgRgb) {
  const a = fgRgba[3]
  if (a >= 0.999) return [fgRgba[0], fgRgba[1], fgRgba[2]]
  return [
    Math.round(fgRgba[0] * a + bgRgb[0] * (1 - a)),
    Math.round(fgRgba[1] * a + bgRgb[1] * (1 - a)),
    Math.round(fgRgba[2] * a + bgRgb[2] * (1 - a)),
  ]
}

export function relativeLuminance([r, g, b]) {
  const lin = [r, g, b].map(c => {
    const x = c / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
}

export function computeContrastRatio(fgHex, bgHex) {
  const fgRgba = parseColorRgba(fgHex)
  const bgRgba = parseColorRgba(bgHex)
  if (!fgRgba || !bgRgba) return null
  const bg = [bgRgba[0], bgRgba[1], bgRgba[2]]
  const fg = compositeOver(fgRgba, bg)
  const l1 = relativeLuminance(fg)
  const l2 = relativeLuminance(bg)
  const hi = Math.max(l1, l2)
  const lo = Math.min(l1, l2)
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2))
}

export function boxesOverlap(a, b, pad = 8) {
  if (!a || !b) return false
  const ax = Number(a.x), ay = Number(a.y), aw = Number(a.width), ah = Number(a.height)
  const bx = Number(b.x), by = Number(b.y), bw = Number(b.width), bh = Number(b.height)
  if (![ax, ay, aw, ah, bx, by, bw, bh].every(Number.isFinite)) return false
  if (aw <= 0 || ah <= 0 || bw <= 0 || bh <= 0) return false
  const p = Number.isFinite(Number(pad)) ? Number(pad) : 8
  return !(
    ax + aw + p <= bx ||
    bx + bw + p <= ax ||
    ay + ah + p <= by ||
    by + bh + p <= ay
  )
}

const BACKGROUND_LAYER_IDS = new Set(['bg', 'background', 'stage', 'root', 'canvasbg', 'bg3d'])

export function evaluateDomBoxesAudit(boxes = {}, { width = 1280, height = 720, safeMarginRatio = 0.04 } = {}) {
  const safeW = clamp(width, 16, 8192)
  const safeH = clamp(height, 16, 8192)
  const safeMargin = clamp(safeMarginRatio, 0, 0.25)
  const issues = []
  const fixSuggestions = []
  const marginX = safeW * safeMargin
  const marginY = safeH * safeMargin
  const validEntries = []

  let entries = []
  if (Array.isArray(boxes)) {
    entries = boxes
      .filter(b => b && typeof b === 'object')
      .map((b, i) => [String(b.id || `el-${i}`), { x: b.x, y: b.y, width: b.width ?? b.w, height: b.height ?? b.h, zIndex: b.zIndex, role: b.role }])
  } else if (boxes && typeof boxes === 'object') {
    entries = Object.entries(boxes)
  } else {
    return { issues, fixSuggestions }
  }

  for (const [id, box] of entries) {
    if (!box || typeof box !== 'object') continue
    const x = Number(box.x), y = Number(box.y), w = Number(box.width), h = Number(box.height)
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) {
      issues.push({ code: 'degenerate-dom-box', element: id, box })
      fixSuggestions.push({ element: id, action: 'restore-positive-box-dimensions', minWidth: 16, minHeight: 16 })
      continue
    }
    validEntries.push([id, { x, y, width: w, height: h }])
    if (!BACKGROUND_LAYER_IDS.has(id.toLowerCase()) && (x < marginX || y < marginY || x + w > safeW - marginX || y + h > safeH - marginY)) {
      issues.push({ code: 'safe-area-overflow', element: id, box: { x, y, width: w, height: h } })
      fixSuggestions.push({
        element: id,
        action: 'inset-to-safe-area',
        dx: x < marginX ? Math.ceil(marginX - x) : (x + w > safeW - marginX ? -Math.ceil(x + w - (safeW - marginX)) : 0),
        dy: y < marginY ? Math.ceil(marginY - y) : (y + h > safeH - marginY ? -Math.ceil(y + h - (safeH - marginY)) : 0),
      })
    }
  }

  if (boxes.audioBar && Number(boxes.audioBar.height) > safeH * 0.10) {
    issues.push({ code: 'audio-bar-too-dominant', heightRatio: Number((Number(boxes.audioBar.height) / safeH).toFixed(3)) })
    fixSuggestions.push({ element: 'audioBar', action: 'demote-to-secondary-hud-under-6pct-height', maxHeightPx: Math.floor(safeH * 0.06) })
  }

  if (boxes.title && boxes.fgPop && boxesOverlap(boxes.title, boxes.fgPop, 12)) {
    issues.push({ code: 'popout-occludes-title', elements: ['title', 'fgPop'] })
    fixSuggestions.push({
      element: 'fgPop',
      action: 'shift-right-or-down',
      dx: Math.ceil((Number(boxes.title.x) + Number(boxes.title.width) + 24) - Number(boxes.fgPop.x)),
      dy: 0,
    })
  }

  for (let i = 0; i < validEntries.length; i++) {
    const [idA, boxA] = validEntries[i]
    if (BACKGROUND_LAYER_IDS.has(idA.toLowerCase())) continue
    for (let j = i + 1; j < validEntries.length; j++) {
      const [idB, boxB] = validEntries[j]
      if (BACKGROUND_LAYER_IDS.has(idB.toLowerCase())) continue
      const isTitlePopPair = (idA === 'title' && idB === 'fgPop') || (idA === 'fgPop' && idB === 'title')
      if (isTitlePopPair) continue
      if (boxesOverlap(boxA, boxB, 8)) {
        issues.push({ code: 'element-occlusion', elements: [idA, idB] })
        fixSuggestions.push({
          element: idB,
          action: 'separate-overlapping-elements',
          dx: Math.ceil((boxA.x + boxA.width + 16) - boxB.x),
          dy: 0,
        })
      }
    }
  }

  return { issues, fixSuggestions }
}

export function evaluateMotionEntropy(sampledStates = []) {
  const list = Array.isArray(sampledStates) ? sampledStates.map(s => typeof s === 'string' ? s : JSON.stringify(s)) : []
  if (list.length < 2) return { motionEntropy: null, isStaticDeadFrame: false, transitions: 0, uniqueStates: list.length, frozenRunMax: list.length }
  let changes = 0
  let frozenRun = 1
  let frozenRunMax = 1
  const unique = new Set([list[0]])
  for (let i = 1; i < list.length; i++) {
    unique.add(list[i])
    if (list[i] !== list[i - 1]) {
      changes++
      frozenRun = 1
    } else {
      frozenRun++
      if (frozenRun > frozenRunMax) frozenRunMax = frozenRun
    }
  }
  const motionEntropy = Number((changes / (list.length - 1)).toFixed(3))
  const isNearStatic = list.length >= 5 && (motionEntropy < 0.2 || frozenRunMax >= Math.ceil(list.length * 0.8))
  return {
    motionEntropy,
    isStaticDeadFrame: motionEntropy === 0 || unique.size <= 1,
    isNearStatic,
    transitions: changes,
    uniqueStates: unique.size,
    frozenRunMax,
  }
}


export function evaluateShotDiversity(shots = []) {
  const list = Array.isArray(shots) ? shots.filter(Boolean) : []
  if (list.length < 2) {
    return { ok: true, diversityScore: 100, consecutiveRepeats: 0, issues: [], fixSuggestions: [] }
  }
  const issues = []
  const fixSuggestions = []
  let repeats = 0
  let dimStreak = 1
  for (let i = 1; i < list.length; i++) {
    const prev = list[i - 1]
    const curr = list[i]
    const prevKind = String(prev.kind || 'kinetic-type')
    const currKind = String(curr.kind || 'kinetic-type')
    if (prevKind === currKind) {
      repeats++
      issues.push({ code: 'look-diversity-repeat', shotIndex: i, kind: currKind, detail: `Consecutive shots ${i - 1} and ${i} use identical template "${currKind}".` })
      fixSuggestions.push({ element: `shots[${i}]`, action: 'rotate-template-between-2d-3d-editorial', avoidKind: currKind })
    }
    const prevPal = prev.colorLock || prev.palette || null
    const currPal = curr.colorLock || curr.palette || null
    if (prevPal && currPal && prevPal === currPal) {
      repeats++
      issues.push({ code: 'palette-diversity-repeat', shotIndex: i, palette: currPal })
      fixSuggestions.push({ element: `shots[${i}]`, action: 'alternate-color-lock', avoidPalette: currPal })
    }
    const prevDim = String(prev.dimension || '')
    const currDim = String(curr.dimension || '')
    if (prevDim && currDim && prevDim === currDim) {
      dimStreak++
      if (dimStreak >= 3) {
        issues.push({ code: 'monotonous-dimension-streak', shotIndex: i, dimension: currDim, streak: dimStreak })
        fixSuggestions.push({ element: `shots[${i}]`, action: currDim === '2d' ? 'switch-to-staggered-3d' : 'switch-to-hypercut-2d' })
      }
    } else {
      dimStreak = 1
    }
  }
  const diversityScore = Math.max(0, 100 - issues.length * 20)
  return { ok: issues.length === 0, diversityScore, consecutiveRepeats: repeats, issues, fixSuggestions }
}


export function getRenderManifestPath(videoPath) {
  return videoPath ? `${videoPath}.manifest.json` : null
}

export function createRenderBinding({
  html = '',
  videoPath = null,
  writeManifest = true,
  project = null,
  projectHash = null,
  audioPath = null,
  audioHash = null,
} = {}) {
  const htmlSha256 = _praCreateHash('sha256').update(String(html || '')).digest('hex')
  let resolvedProjectHash = projectHash || null
  if (!resolvedProjectHash && project !== null && project !== undefined) {
    const serialized = typeof project === 'string' ? project : JSON.stringify(project)
    resolvedProjectHash = _praCreateHash('sha256').update(serialized).digest('hex')
  }
  let resolvedAudioHash = audioHash || null
  if (!resolvedAudioHash && audioPath && existsSync(audioPath)) {
    resolvedAudioHash = _praCreateHash('sha256').update(readFileSync(audioPath)).digest('hex')
  }
  let videoSha256 = null
  let videoBytes = 0
  let manifestPath = null
  let manifestHash = null
  if (videoPath && existsSync(videoPath)) {
    const buf = readFileSync(videoPath)
    videoSha256 = _praCreateHash('sha256').update(buf).digest('hex')
    videoBytes = buf.length
    const baseManifest = {
      version: 1,
      htmlSha256,
      videoSha256,
      videoBytes,
      ...(resolvedProjectHash ? { projectHash: resolvedProjectHash } : {}),
      ...(resolvedAudioHash ? { audioHash: resolvedAudioHash } : {}),
      createdAt: new Date().toISOString(),
    }
    manifestHash = _praCreateHash('sha256').update(JSON.stringify(baseManifest)).digest('hex')
    if (writeManifest) {
      manifestPath = getRenderManifestPath(videoPath)
      writeFileSync(manifestPath, JSON.stringify({ ...baseManifest, manifestHash }, null, 2), 'utf8')
    }
  }
  return {
    htmlSha256,
    videoSha256,
    videoBytes,
    projectHash: resolvedProjectHash,
    audioHash: resolvedAudioHash,
    manifestHash,
    videoPath: videoPath || null,
    manifestPath,
  }
}

export function auditHtmlSceneLayout({
  html = '',
  width = 1280,
  height = 720,
  durationSec = 6,
  checkpoints = [0.1, 0.35, 0.7, 0.95],
  fgHex = null,
  bgHex = null,
  isLargeText = false,
  domBoxesByCheckpoint = null,
  sampledStates = null,
  sceneCutCount = null,
  shots = null,
  overlapCheckpoints = null,
  renderedVideoPath = null,
  overlapContactSheet = null,
  expectedHtmlHash = null,
  expectedVideoSha256 = null,
  transitionOverlapAudit = null,
  evidence = null,
  ffmpegPath = 'ffmpeg',
  styleSpec = null,
  motionDiagnostics = null,
  shotSpec = null,
} = {}) {
  const issues = []
  const fixSuggestions = []
  const src = String(html || '')

  if (!src.trim()) {
    return {
      schemaVersion: 2,
      ok: false,
      passed: false,
      score: 0,
      issues: [{ code: 'empty-html' }],
      fixSuggestions: [],
      checkpointsAudited: [],
      aestheticGuardrail: { ok: true, override: false, warnings: [], ledgerEntries: [] },
      softMotionDiagnostics: { verdict: 'warn-only', blocked: false, jerkSource: 'none', computedJerk: null, curveDiagnostics: null, warnings: [] },
      contactSheetRequirement: null,
    }
  }

  if (!/window\.renderFrame|window\.renderAt/.test(src)) {
    issues.push({ code: 'missing-render-hook', detail: 'Scene does not expose window.renderFrame(t) or window.renderAt(t).' })
    fixSuggestions.push({ element: 'script', action: 'expose-window-renderFrame' })
  }

  const minContrastRequired = isLargeText ? 3.0 : 4.5
  let contrastRatio = null
  if (fgHex || bgHex) {
    if (fgHex && bgHex) {
      contrastRatio = computeContrastRatio(fgHex, bgHex)
      if (contrastRatio === null) {
        issues.push({ code: 'invalid-color-token', fgHex: String(fgHex), bgHex: String(bgHex) })
        fixSuggestions.push({ element: 'palette', action: 'provide-valid-hex-or-rgb-color' })
      } else if (contrastRatio < minContrastRequired) {
        issues.push({ code: 'low-wcag-contrast', contrastRatio, minRequired: minContrastRequired })
        fixSuggestions.push({ element: 'palette', action: 'increase-foreground-luminance', currentRatio: contrastRatio })
      }
    } else {
      issues.push({ code: 'incomplete-contrast-pair', fgHex: fgHex || null, bgHex: bgHex || null })
      fixSuggestions.push({ element: 'palette', action: 'provide-both-fgHex-and-bgHex' })
    }
  }

  const checkpointsRequested = Array.isArray(checkpoints) && checkpoints.length ? checkpoints.map(Number).filter(Number.isFinite) : [0.1, 0.35, 0.7, 0.95]
  const cpList = checkpointsRequested.length ? checkpointsRequested : [0.1, 0.35, 0.7, 0.95]
  const checkpointsUsed = []
  const audited = []
  let safeAreaOverflowCount = 0
  let occlusionCount = 0
  let domBoxesReceived = 0
  let domBoxesApplied = 0
  const droppedKeys = []
  let droppedReason = null

  if (domBoxesByCheckpoint && typeof domBoxesByCheckpoint === 'object' && !Array.isArray(domBoxesByCheckpoint)) {
    const rawKeys = Object.keys(domBoxesByCheckpoint)
    const countBoxes = (v) => Array.isArray(v) ? v.filter(b => b && typeof b === 'object').length : (v && typeof v === 'object' ? Object.keys(v).length : 0)
    domBoxesReceived = rawKeys.reduce((sum, k) => sum + countBoxes(domBoxesByCheckpoint[k]), 0)
    const matchedKeys = new Set()
    for (const cp of cpList) {
      const p = clamp(cp, 0, 1)
      const tSec = Number((p * Math.max(0.1, Number(durationSec) || 6)).toFixed(3))
      const kStr = String(cp)
      let boxes = null
      let matchedKey = null
      if (Object.prototype.hasOwnProperty.call(domBoxesByCheckpoint, kStr)) {
        boxes = domBoxesByCheckpoint[kStr]; matchedKey = kStr
      } else if (Object.prototype.hasOwnProperty.call(domBoxesByCheckpoint, p)) {
        boxes = domBoxesByCheckpoint[p]; matchedKey = String(p)
      }
      let cpIssues = []
      if (boxes) {
        matchedKeys.add(matchedKey)
        domBoxesApplied += countBoxes(boxes)
        const res = evaluateDomBoxesAudit(boxes, { width, height })
        cpIssues = res.issues
        for (const iss of res.issues) {
          if (iss.code === 'safe-area-overflow') safeAreaOverflowCount++
          if (iss.code === 'popout-occludes-title' || iss.code === 'element-occlusion') occlusionCount++
        }
        issues.push(...res.issues.map(i => ({ ...i, checkpoint: p, tSec })))
        fixSuggestions.push(...res.fixSuggestions.map(f => ({ ...f, checkpoint: p, tSec })))
      }
      if (boxes) checkpointsUsed.push(p)
      audited.push({ checkpoint: p, tSec, issueCount: cpIssues.length, applied: Boolean(boxes) })
    }
    for (const rk of rawKeys) {
      if (matchedKeys.has(rk)) continue
      const val = domBoxesByCheckpoint[rk]
      const numKey = Number(rk)
      if (val && typeof val === 'object' && Number.isFinite(numKey) && numKey >= 0 && numKey <= 1) {
        const p = clamp(numKey, 0, 1)
        const tSec = Number((p * Math.max(0.1, Number(durationSec) || 6)).toFixed(3))
        domBoxesApplied += countBoxes(val)
        checkpointsUsed.push(p)
        const res = evaluateDomBoxesAudit(val, { width, height })
        for (const iss of res.issues) {
          if (iss.code === 'safe-area-overflow') safeAreaOverflowCount++
          if (iss.code === 'popout-occludes-title' || iss.code === 'element-occlusion') occlusionCount++
        }
        issues.push(...res.issues.map(i => ({ ...i, checkpoint: p, tSec, legacyKey: rk })))
        fixSuggestions.push(...res.fixSuggestions.map(f => ({ ...f, checkpoint: p, tSec, legacyKey: rk })))
        audited.push({ checkpoint: p, tSec, issueCount: res.issues.length, applied: true, legacyKey: rk })
      } else {
        droppedKeys.push(rk)
      }
    }
    if (droppedKeys.length > 0) {
      droppedReason = `unmatched-checkpoint-keys: [${droppedKeys.join(', ')}]`
      issues.push({ code: 'invalid-dom-boxes-format', droppedKeys, detail: droppedReason })
      fixSuggestions.push({ element: 'domBoxesByCheckpoint', action: 'use-checkpoint-keys-matching-checkpoints-0-to-1' })
    }
  } else {
    if (domBoxesByCheckpoint !== null && domBoxesByCheckpoint !== undefined) {
      domBoxesReceived = Array.isArray(domBoxesByCheckpoint) ? domBoxesByCheckpoint.length : 1
      droppedReason = 'domBoxesByCheckpoint-must-be-object-map'
      issues.push({ code: 'invalid-dom-boxes-format', detail: droppedReason })
    }
    for (const cp of cpList) {
      const p = clamp(cp, 0, 1)
      const tSec = Number((p * Math.max(0.1, Number(durationSec) || 6)).toFixed(3))
      audited.push({ checkpoint: p, tSec, issueCount: 0, applied: false })
    }
  }

  const dur = Math.max(0.1, Number(durationSec) || 6)
  if (dur >= 8 && Number.isFinite(Number(sceneCutCount))) {
    const avgShotSec = dur / Math.max(1, Number(sceneCutCount))
    if (avgShotSec > 4.5) {
      issues.push({ code: 'ppt-pacing-too-slow', avgShotSec: Number(avgShotSec.toFixed(2)), maxRecommendedShotSec: 3.0 })
      fixSuggestions.push({ element: 'timeline', action: 'split-into-1.2s-to-2.5s-micro-shots-with-xfade-or-sequence' })
    }
  }

  const entropy = sampledStates ? evaluateMotionEntropy(sampledStates) : { motionEntropy: null, isStaticDeadFrame: false, isNearStatic: false, transitions: 0, uniqueStates: 0, frozenRunMax: 0 }
  if (entropy.isStaticDeadFrame) {
    issues.push({ code: 'static-dead-frame', motionEntropy: entropy.motionEntropy })
    fixSuggestions.push({ element: 'window.renderFrame', action: 'animate-properties-across-time' })
  } else if (entropy.isNearStatic) {
    issues.push({ code: 'near-static-freeze', motionEntropy: entropy.motionEntropy, frozenRunMax: entropy.frozenRunMax })
    fixSuggestions.push({ element: 'window.renderFrame', action: 'reduce-frozen-frame-runs' })
  }

  const diversity = Array.isArray(shots) ? evaluateShotDiversity(shots) : null
  if (diversity && !diversity.ok) {
    issues.push(...diversity.issues)
    fixSuggestions.push(...diversity.fixSuggestions)
  }

  const hasPostFx = /globalCompositeOperation|feGaussianBlur|dsh-ae-halation|vignette|rgbashift|filter\s*:/i.test(src)
  const score = Math.max(0, 100 - issues.length * 20)
  const unverifiedChecks = []
  if (!hasPostFx) unverifiedChecks.push('post-fx-presence')
  if (!domBoxesByCheckpoint) unverifiedChecks.push('dom-collision-and-safe-area')
  if (!sampledStates) unverifiedChecks.push('motion-entropy')
  if (contrastRatio === null) unverifiedChecks.push('wcag-contrast')
  const unverifiedCheckpoints = audited.filter(a => !a.applied).map(a => a.checkpoint)
  if (domBoxesReceived > 0 && domBoxesApplied === 0) {
    if (!unverifiedChecks.includes('dom-collision-and-safe-area')) unverifiedChecks.push('dom-collision-and-safe-area')
  }
  if (domBoxesApplied > 0 && unverifiedCheckpoints.length > 0) {
    unverifiedChecks.push('partial-dom-coverage')
  }
  const hasUnverifiedEvidence = unverifiedChecks.length > 0
  const auditDepth = unverifiedChecks.length === 0
    ? 'full-dom-and-entropy'
    : (domBoxesApplied > 0 && contrastRatio !== null ? 'dom-and-contrast' : 'structural-only')
  const calibratedScore = auditDepth === 'structural-only' ? Math.min(score, 60) : (hasUnverifiedEvidence ? Math.min(score, 85) : score)
  const hasCallerTransitionAudit = Boolean(transitionOverlapAudit && typeof transitionOverlapAudit === 'object')
  const ghostingSelfReported = hasCallerTransitionAudit && !isTrustedEvidence(transitionOverlapAudit)
  const subtitleGhostingConclusion = ghostingSelfReported
    ? 'self-reported-unverified'
    : (hasCallerTransitionAudit
        ? (transitionOverlapAudit.ok === false || (Array.isArray(transitionOverlapAudit.ghostingRisks) && transitionOverlapAudit.ghostingRisks.length > 0)
            ? 'ghosting-risk-detected'
            : 'no-ghosting-risk')
        : 'unknown-no-transition-audit')
  let contactSheetEvidence
  if (Array.isArray(overlapCheckpoints) && overlapCheckpoints.length > 0 && renderedVideoPath) {
    const rendered = renderOverlapContactSheet({ videoPath: renderedVideoPath, overlapCheckpoints, ffmpegPath })
    contactSheetEvidence = rendered.generated
      ? _sealRuntimeEvidence({ ...rendered, selfReported: false, subtitleGhostingConclusion }, { source: 'audit-rendered', reason: null })
      : wrapEvidence({ ...rendered, selfReported: false, subtitleGhostingConclusion }, { trustLevel: TRUST_LEVELS.UNVERIFIED, source: 'audit-rendered', reason: rendered.reason })
  } else if (overlapContactSheet && typeof overlapContactSheet === 'object') {
    contactSheetEvidence = wrapEvidence(
      { ...overlapContactSheet, ok: false, generated: false, selfReported: true, reason: 'self-reported-contact-sheet-not-verified', subtitleGhostingConclusion },
      { trustLevel: TRUST_LEVELS.CALLER_SUPPLIED, source: 'caller-supplied', reason: 'self-reported-contact-sheet-not-verified' }
    )
  } else if (Array.isArray(overlapCheckpoints) && overlapCheckpoints.length > 0) {
    const rendered = renderOverlapContactSheet({ videoPath: renderedVideoPath, overlapCheckpoints, ffmpegPath })
    contactSheetEvidence = wrapEvidence(
      { ...rendered, selfReported: false, subtitleGhostingConclusion },
      { trustLevel: TRUST_LEVELS.UNVERIFIED, source: 'audit-rendered', reason: rendered.reason }
    )
  } else {
    contactSheetEvidence = wrapEvidence(
      { ok: false, generated: false, selfReported: false, outputPath: null, bytes: 0, filter: null, frames: [], reason: 'no-overlap-checkpoints', subtitleGhostingConclusion },
      { trustLevel: TRUST_LEVELS.UNVERIFIED, source: 'none', reason: 'no-overlap-checkpoints' }
    )
  }
  if ((Array.isArray(overlapCheckpoints) && overlapCheckpoints.length > 0 && !contactSheetEvidence.verified) || contactSheetEvidence.selfReported) {
    if (!unverifiedChecks.includes('overlap-contact-sheet')) unverifiedChecks.push('overlap-contact-sheet')
  }
  const actualHtmlHash = _praCreateHash('sha256').update(String(html || '')).digest('hex')
  const actualVideoSha256 = (renderedVideoPath && existsSync(renderedVideoPath))
    ? _praCreateHash('sha256').update(readFileSync(renderedVideoPath)).digest('hex')
    : null
  let normExpHtml = (typeof expectedHtmlHash === 'string' && expectedHtmlHash.trim()) ? expectedHtmlHash.trim().toLowerCase() : null
  let normExpVideo = (typeof expectedVideoSha256 === 'string' && expectedVideoSha256.trim()) ? expectedVideoSha256.trim().toLowerCase() : null
  let bindingSource = (normExpHtml || normExpVideo) ? 'caller-supplied' : 'none'
  // Auto-load sidecar .manifest.json when renderedVideoPath is present and caller didn't pass both hashes
  const sidecarPath = getRenderManifestPath(renderedVideoPath)
  if ((!normExpHtml || !normExpVideo) && sidecarPath && existsSync(sidecarPath)) {
    try {
      const m = JSON.parse(readFileSync(sidecarPath, 'utf8'))
      if (m && typeof m === 'object') {
        if (!normExpHtml && typeof m.htmlSha256 === 'string' && m.htmlSha256.trim()) {
          normExpHtml = m.htmlSha256.trim().toLowerCase()
          bindingSource = 'sidecar-manifest'
        }
        if (!normExpVideo && typeof m.videoSha256 === 'string' && m.videoSha256.trim()) {
          normExpVideo = m.videoSha256.trim().toLowerCase()
          bindingSource = 'sidecar-manifest'
        }
      }
    } catch { /* ignore unreadable manifest */ }
  }
  const htmlOk = normExpHtml ? (normExpHtml === actualHtmlHash) : null
  const videoOk = normExpVideo ? (Boolean(actualVideoSha256) && normExpVideo === actualVideoSha256) : null
  let bindingStatus
  if (htmlOk === false || videoOk === false) bindingStatus = 'mismatch'
  else if (htmlOk === true && videoOk === true) bindingStatus = 'verified'
  else if (htmlOk === true || videoOk === true) bindingStatus = 'partial'
  else bindingStatus = 'unbound'
  const htmlVideoBinding = {
    status: bindingStatus,
    bindingSource,
    manifestPath: (sidecarPath && existsSync(sidecarPath)) ? sidecarPath : null,
    expectedHtmlHash: normExpHtml,
    actualHtmlHash,
    expectedVideoSha256: normExpVideo,
    actualVideoSha256,
    htmlMatched: htmlOk,
    videoMatched: videoOk,
  }
  // Partial or unbound binding when a rendered video is audited MUST enter unverifiedChecks and block passed
  if ((renderedVideoPath && (bindingStatus === 'partial' || bindingStatus === 'unbound')) || bindingStatus === 'partial') {
    if (!unverifiedChecks.includes('html-video-binding')) unverifiedChecks.push('html-video-binding')
  }
  if (htmlOk === false) {
    issues.push({ severity: 'error', code: 'HTML_VIDEO_BINDING_MISMATCH', message: 'Provided expectedHtmlHash does not match the audited HTML.' })
  }
  if (videoOk === false) {
    issues.push({ severity: 'error', code: 'VIDEO_SHA256_MISMATCH', message: 'Provided expectedVideoSha256 does not match the rendered MP4 bytes; swapped or arbitrary MP4 rejected.' })
  }
  const mergedEvidence = {
    ...(evidence && typeof evidence === 'object' ? evidence : {}),
    overlapContactSheet: contactSheetEvidence,
    htmlVideoBinding,
  }
  return {
    ok: true,
    passed: issues.length === 0 && !hasUnverifiedEvidence && unverifiedChecks.length === 0,
    unverifiedCheckpoints,
    auditDepth,
    unverifiedChecks,
    contactSheetEvidence,
    evidence: mergedEvidence,
    checkpointsRequested,
    checkpointsUsed,
    domBoxesReceived,
    domBoxesApplied,
    droppedReason,
    score: calibratedScore,
    hasPostFx,
    contrastRatio,
    motionEntropy: entropy.motionEntropy,
    isStaticDeadFrame: entropy.isStaticDeadFrame,
    safeAreaOverflowCount,
    occlusionCount,
    diversityScore: diversity ? diversity.diversityScore : null,
    issues,
    fixSuggestions,
    checkpointsAudited: audited,
    schemaVersion: 2,
    aestheticGuardrail: auditAestheticAntiPatterns(styleSpec || {}, src),
    softMotionDiagnostics: motionDiagnostics
      ? evaluateSoftMotionDiagnostics(motionDiagnostics)
      : { verdict: 'warn-only', blocked: false, jerkSource: 'none', computedJerk: null, curveDiagnostics: null, warnings: [] },
    contactSheetRequirement: shotSpec ? verifyContactSheetEvidence(shotSpec, overlapContactSheet) : null,
  }
}

/**
 * Enhanced givemotion-style pre-render check for text clipping, micro font size,
 * and unreadable brief flash text (all optional / non-breaking).
 */
export function evaluateTextReadabilityAndClipping(textItems = [], { minFontPx = 16, charsPerSec = 14 } = {}) {
  const issues = []
  const fixSuggestions = []
  const list = Array.isArray(textItems) ? textItems : []

  for (const [idx, item] of list.entries()) {
    if (!item || typeof item !== 'object') continue
    const id = String(item.id || `text_${idx}`)
    const text = String(item.text || '')
    const fontSizePx = Number(item.fontSizePx)
    const durationSec = Number(item.durationSec)
    const scrollWidth = Number(item.scrollWidth)
    const clientWidth = Number(item.clientWidth)
    const scrollHeight = Number(item.scrollHeight)
    const clientHeight = Number(item.clientHeight)

    if (Number.isFinite(scrollWidth) && Number.isFinite(clientWidth) && clientWidth > 0 && scrollWidth > clientWidth + 2) {
      issues.push({ code: 'text-clipped-horizontal', element: id, overflowPx: Math.round(scrollWidth - clientWidth) })
      fixSuggestions.push({ element: id, action: 'widen-box-or-reduce-font-size', overflowPx: Math.round(scrollWidth - clientWidth) })
    }
    if (Number.isFinite(scrollHeight) && Number.isFinite(clientHeight) && clientHeight > 0 && scrollHeight > clientHeight + 2) {
      issues.push({ code: 'text-clipped-vertical', element: id, overflowPx: Math.round(scrollHeight - clientHeight) })
      fixSuggestions.push({ element: id, action: 'increase-box-height-or-wrap-copy', overflowPx: Math.round(scrollHeight - clientHeight) })
    }
    if (Number.isFinite(fontSizePx) && fontSizePx > 0 && fontSizePx < minFontPx) {
      issues.push({ code: 'text-too-small', element: id, fontSizePx, minFontPx })
      fixSuggestions.push({ element: id, action: 'increase-font-size', recommendedMinPx: minFontPx })
    }
    if (text.trim().length > 0 && Number.isFinite(durationSec) && durationSec > 0) {
      const minReadableSec = Number(Math.max(0.8, text.trim().length / Math.max(1, charsPerSec)).toFixed(2))
      if (durationSec < minReadableSec) {
        issues.push({ code: 'text-too-brief-to-read', element: id, durationSec, minReadableSec })
        fixSuggestions.push({ element: id, action: 'extend-text-hold-duration', recommendedMinSec: minReadableSec })
      }
    }
  }

  return { ok: issues.length === 0, checkedCount: list.length, issues, fixSuggestions }
}

/**
 * Self-contained 4px/8px spatial-scale & safe-area layout audit for video cards.
 * Aligned with modules/svg-motion/design-system.js SPACING_TOKENS_PX (Carbon/Atlassian).
 */
export function evaluateSpacingTokenAudit(elements = [], {
  width = 1920,
  height = 1080,
  safeAreaPx = null,
  minGapPx = 8,
} = {}) {
  const safeW = Math.max(1, Number(width) || 1920)
  const safeH = Math.max(1, Number(height) || 1080)
  const sx = safeAreaPx && Number.isFinite(Number(safeAreaPx.x)) ? Math.max(0, Number(safeAreaPx.x)) : Math.round(safeW * 0.05)
  const sy = safeAreaPx && Number.isFinite(Number(safeAreaPx.y)) ? Math.max(0, Number(safeAreaPx.y)) : Math.round(safeH * 0.05)
  const minGap = Math.max(0, Number(minGapPx) || 0)
  const boxes = (Array.isArray(elements) ? elements : []).map((el, i) => ({
    id: String(el?.id || `el_${i}`),
    x: Number(el?.x) || 0,
    y: Number(el?.y) || 0,
    width: Math.max(0, Number(el?.width) || 0),
    height: Math.max(0, Number(el?.height) || 0),
  }))

  const issues = []
  const fixSuggestions = []
  for (const b of boxes) {
    if (b.x < sx || b.y < sy || b.x + b.width > safeW - sx || b.y + b.height > safeH - sy) {
      issues.push({ code: 'layout-outside-safe-area', element: b.id })
      fixSuggestions.push({ element: b.id, action: 'clamp-inside-safe-area', safeAreaPx: { x: sx, y: sy } })
    }
  }
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]
      const b = boxes[j]
      const gapX = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width))
      const gapY = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height))
      if (gapX < 0 && gapY < 0) {
        issues.push({ code: 'layout-element-overlap', element: `${a.id}:${b.id}` })
        fixSuggestions.push({ element: a.id, action: 'separate-overlapping-elements', peer: b.id })
      } else {
        const edgeGap = Math.max(gapX, gapY)
        if (edgeGap >= 0 && edgeGap < minGap - 0.25) {
          issues.push({ code: 'layout-tight-spacing', element: `${a.id}:${b.id}`, gapPx: Number(edgeGap.toFixed(1)), minGapPx: minGap })
          fixSuggestions.push({ element: a.id, action: 'expand-gap-to-spacing-token', recommendedMinGapPx: minGap })
        }
      }
    }
  }

  return { ok: issues.length === 0, checkedCount: boxes.length, safeAreaPx: { x: sx, y: sy }, issues, fixSuggestions }
}
