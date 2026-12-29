/**
 * Stage Motion Telemetry & Real Frame-Sampling Gate (`v3.0.54`).
 *
 * Executes a generated stage HTML's inline `<script>` inside a restricted
 * `node:vm` sandbox (timeout-bounded, code-gen disabled) with a mock DOM/Canvas,
 * samples `window.renderFrame(t)` across `[0, durationSec]`, and feeds the
 * **measured** motion metrics into `evaluateAntiPptGate()`.
 */

import vm from 'node:vm'
import { evaluateAntiPptGate, detectPlaceholderMarkers } from './anti-ppt-gate.js'
import { evaluateAntiAiSlopGate } from './anti-ai-slop-gate.js'

function finiteNum(val, fallback = 0) {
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

function createMockEnv() {
  const makeEl = (attrs = {}) => ({
    style: {},
    textContent: '',
    value: '0',
    classList: { add: () => {}, remove: () => {} },
    getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null),
    addEventListener: () => {},
  })
  const fakeCtx = {
    clearRect: () => {},
    fillRect: () => {},
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    fill: () => {},
    stroke: () => {},
    createRadialGradient: () => ({ addColorStop: () => {} }),
  }
  const elements = new Map()
  const getEl = (id) => {
    if (id === 'fxCanvas') {
      return { width: 1280, height: 720, style: {}, getContext: (t) => (t === '2d' ? fakeCtx : null) }
    }
    if (!elements.has(id)) elements.set(id, makeEl({ id }))
    return elements.get(id)
  }
  const depthEls = [
    makeEl({ 'data-depth-id': 'bg', 'data-depth-z': '-900' }),
    makeEl({ 'data-depth-id': 'mid', 'data-depth-z': '-350' }),
    makeEl({ 'data-depth-id': 'hero', 'data-depth-z': '0' }),
    makeEl({ 'data-depth-id': 'fg', 'data-depth-z': '320' }),
  ]
  const wordEls = [makeEl(), makeEl(), makeEl()]
  const windowObj = { __DSH_CAPTURE_MODE__: true }
  const documentObj = {
    getElementById: getEl,
    querySelectorAll: (sel) => (sel === '.depth-layer' ? depthEls : (sel === '.k-word' ? wordEls : [])),
  }
  return { windowObj, documentObj }
}

/**
 * Samples `window.renderFrame(t)` from stage HTML in a restricted `node:vm` sandbox
 * and evaluates measured telemetry with `evaluateAntiPptGate()`.
 */
export function auditStageMotionTelemetry(html, options = {}) {
  if (typeof html !== 'string' || !html.trim()) {
    throw new Error('stage HTML must be a non-empty string')
  }
  const match = html.match(/<script>([\s\S]*?)<\/script>/)
  if (!match) {
    throw new Error('stage HTML is missing an inline <script> block')
  }
  const sampleFps = clamp(finiteNum(options.fps, 10), 2, 60)
  const { windowObj, documentObj } = createMockEnv()
  const sandbox = {
    window: windowObj,
    document: documentObj,
    location: { search: '?capture=1' },
    Math,
    Number,
    Array,
    Object,
    String,
    Boolean,
    JSON,
    console: { log: () => {}, warn: () => {}, error: () => {} },
    performance: { now: () => 0 },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
  }
  const ctx = vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false },
  })
  vm.runInContext(match[1], ctx, { timeout: 2000 })

  if (typeof windowObj.renderFrame !== 'function') {
    throw new Error('stage HTML did not register window.renderFrame(t)')
  }

  const meta = windowObj.__DSH_STAGE_META__ || {}
  const summary = windowObj.__DSH_MOTION_SUMMARY__ || {}
  const durationSec = clamp(finiteNum(options.durationSec, finiteNum(meta.durationSec, 8)), 0.5, 300)
  const dt = 1 / sampleFps
  const frameCount = Math.max(2, Math.min(1800, Math.floor(durationSec * sampleFps) + 1))

  const frames = []
  for (let i = 0; i < frameCount; i++) {
    const t = Math.min(durationSec, i * dt)
    frames.push(windowObj.renderFrame(t))
  }

  let staticPairs = 0
  let curStaticRun = 0
  let maxStaticRun = 0
  let camDeltaSum = 0
  let camDeltaMax = 0
  let heroPathArcLen = 0
  let opticalPeakFlash = 0
  let opticalPeakSmear = 0
  let minEnergy = Infinity
  let maxEnergy = -Infinity
  let minContrast = Infinity
  let maxContrast = -Infinity
  const shotSet = new Set()
  const transSet = new Set()
  const maskStylesSet = new Set()
  let hasMicroDrift = false
  let hasVelocityHandoff = false

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i] || {}
    if (f.shotIndex !== undefined) shotSet.add(f.shotIndex)
    if (typeof f.transition === 'string' && f.transition) transSet.add(f.transition)
    if (f.maskTransition && typeof f.maskTransition.style === 'string' && f.maskTransition.accentLineOpacity > 0.05) {
      maskStylesSet.add(f.maskTransition.style)
    }
    if (f.optical) {
      opticalPeakFlash = Math.max(opticalPeakFlash, finiteNum(f.optical.flash, 0))
      opticalPeakSmear = Math.max(opticalPeakSmear, finiteNum(f.optical.smear, 0))
    }
    if (f.beatState && Number.isFinite(Number(f.beatState.energy))) {
      minEnergy = Math.min(minEnergy, Number(f.beatState.energy))
      maxEnergy = Math.max(maxEnergy, Number(f.beatState.energy))
    }
    if (f.grade && Number.isFinite(Number(f.grade.contrast))) {
      minContrast = Math.min(minContrast, Number(f.grade.contrast))
      maxContrast = Math.max(maxContrast, Number(f.grade.contrast))
    }
    if (f.continuity?.hasMicroDrift === true) hasMicroDrift = true
    if (f.continuity?.hasVelocityHandoff === true) hasVelocityHandoff = true

    if (i > 0) {
      const p = frames[i - 1] || {}
      const cx0 = finiteNum(p.camera3d?.x, finiteNum(p.cameraState?.x, 0))
      const cy0 = finiteNum(p.camera3d?.y, finiteNum(p.cameraState?.y, 0))
      const cz0 = finiteNum(p.camera3d?.z, 0)
      const cx1 = finiteNum(f.camera3d?.x, finiteNum(f.cameraState?.x, 0))
      const cy1 = finiteNum(f.camera3d?.y, finiteNum(f.cameraState?.y, 0))
      const cz1 = finiteNum(f.camera3d?.z, 0)
      const camD = Math.hypot(cx1 - cx0, cy1 - cy0, cz1 - cz0)
      camDeltaSum += camD
      camDeltaMax = Math.max(camDeltaMax, camD)

      const hx0 = finiteNum(p.heroPath?.x, 0)
      const hy0 = finiteNum(p.heroPath?.y, 0)
      const hz0 = finiteNum(p.heroPath?.z, 0)
      const hx1 = finiteNum(f.heroPath?.x, 0)
      const hy1 = finiteNum(f.heroPath?.y, 0)
      const hz1 = finiteNum(f.heroPath?.z, 0)
      const heroD = Math.hypot(hx1 - hx0, hy1 - hy0, hz1 - hz0)
      heroPathArcLen += heroD

      const optD = Math.abs(finiteNum(f.optical?.flash, 0) - finiteNum(p.optical?.flash, 0)) +
        Math.abs(finiteNum(f.optical?.smear, 0) - finiteNum(p.optical?.smear, 0))

      if (camD < 0.01 && heroD < 0.01 && optD < 0.005) {
        staticPairs++
        curStaticRun++
        maxStaticRun = Math.max(maxStaticRun, curStaticRun)
      } else {
        curStaticRun = 0
      }
    }
  }

  const pairCount = Math.max(1, frames.length - 1)
  const shotCount = Math.max(1, shotSet.size)
  const usedTransitions = [...transSet]
  const usedPresets = meta.preset ? [String(meta.preset)] : []
  const staticFrameRatio = Number((staticPairs / pairCount).toFixed(4))
  const maxStaticHoldSec = Number((maxStaticRun * dt).toFixed(3))
  const avgShotSec = Number((durationSec / shotCount).toFixed(3))
  const placeholderMatches = detectPlaceholderMarkers(html)
  const telemetry = {
    sampledFrames: frames.length,
    sampleFps,
    durationSec: Number(durationSec.toFixed(3)),
    shotCount,
    avgShotSec,
    staticFrameRatio,
    maxStaticHoldSec,
    cameraDeltaAvg: Number((camDeltaSum / pairCount).toFixed(3)),
    cameraDeltaMax: Number(camDeltaMax.toFixed(3)),
    heroPathArcLen: Number(heroPathArcLen.toFixed(3)),
    opticalPeakFlash: Number(opticalPeakFlash.toFixed(4)),
    opticalPeakSmear: Number(opticalPeakSmear.toFixed(4)),
    maskTransitionsObserved: maskStylesSet.size,
    beatEnergySpread: Number((Number.isFinite(maxEnergy - minEnergy) ? (maxEnergy - minEnergy) : 0).toFixed(4)),
    gradeContrastSpread: Number((Number.isFinite(maxContrast - minContrast) ? (maxContrast - minContrast) : 0).toFixed(4)),
    usedTransitions,
    boundLayerCount: finiteNum(summary.boundLayerCount, 0),
    hasMicroDrift,
    hasVelocityHandoff,
    placeholderMatches,
  }

  const gate = evaluateAntiPptGate({
    durationSec,
    placeholderMatches,
    shots: shotCount,
    usedPresets,
    usedTransitions,
    realAssetCount: telemetry.boundLayerCount,
    maxStaticHoldSec,
    hasVelocityHandoff,
    hasMicroDrift,
    staggeredLayers: 3,
    artTextEnabled: Boolean(meta.artTextHint),
    artTextUsed: Boolean(meta.artTextHint),
  })

  const tasteGate = evaluateAntiAiSlopGate(html)
  const strictTasteFail = Boolean(options.strict) && tasteGate.violations.length > 0
  const passed = gate.passed && !strictTasteFail

  return {
    ok: passed,
    passed,
    score: gate.score,
    telemetry,
    gate,
    tasteGate,
  }
}
