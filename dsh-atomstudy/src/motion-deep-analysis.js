/**
 * Deep Motion & Visual Logic Analyzer for dsh-atomstudy.
 * Pure Node.js functions operating on rgb24 sample buffers and frame statistics:
 * - Blur/sharpness variation detection (Laplacian variance proxy)
 * - B&W impact strobe sequence recognition (logical intent, not isolated frame description)
 * - Rapid-motion burst detection & approximate easing formula fitting
 * - Compact token-saving structured summary report
 */

function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v) || 0))
}

function lumaAt(rgb, width, x, y) {
  const idx = (y * width + x) * 3
  return 0.2126 * rgb[idx] + 0.7152 * rgb[idx + 1] + 0.0722 * rgb[idx + 2]
}

/**
 * Estimate frame sharpness via discrete 2D Laplacian variance (0 = completely flat/blurred).
 */
export function estimateBlurSharpness(rgb, width, height) {
  if (!rgb || !width || !height || width < 3 || height < 3) return 0
  if (rgb.length < width * height * 3) return 0

  let sum = 0
  let sumSq = 0
  let count = 0
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const c = lumaAt(rgb, width, x, y)
      const lap = (
        lumaAt(rgb, width, x - 1, y) +
        lumaAt(rgb, width, x + 1, y) +
        lumaAt(rgb, width, x, y - 1) +
        lumaAt(rgb, width, x, y + 1) -
        4 * c
      )
      sum += lap
      sumSq += lap * lap
      count++
    }
  }
  if (!count) return 0
  const mean = sum / count
  return Math.max(0, Number((sumSq / count - mean * mean).toFixed(3)))
}

/**
 * Classify blur/focus-pull changes across a frame sequence.
 */
export function detectBlurTransitions(sharpnessCurve = []) {
  const vals = Array.isArray(sharpnessCurve) ? sharpnessCurve.map(v => Math.max(0, Number(v) || 0)) : []
  if (vals.length < 3) return []
  const maxS = Math.max(...vals, 1)
  const events = []
  for (let i = 1; i < vals.length; i++) {
    const prev = vals[i - 1] / maxS
    const curr = vals[i] / maxS
    const delta = curr - prev
    if (Math.abs(delta) >= 0.35) {
      events.push({
        frameIndex: i,
        type: delta < 0 ? 'defocus-blur-in' : 'focus-pull-sharpen',
        label: delta < 0 ? '画面模糊虚化过渡' : '焦点拉回清晰化过渡',
        deltaNormalized: Number(delta.toFixed(3)),
      })
    }
  }
  return events
}

/**
 * Recognize multi-frame B&W impact strobe animation patterns rather than isolated frames.
 * Each frame stat expects: { meanLuma (0-255), meanSat (0-1), contrast (0-1) }.
 */
export function detectBwImpactStrobe(frameStats = []) {
  const list = Array.isArray(frameStats) ? frameStats : []
  if (list.length < 3) return []

  const isBwFrame = f => Number(f?.meanSat ?? 1) <= 0.14
  const events = []
  let i = 0
  while (i < list.length) {
    if (!isBwFrame(list[i])) {
      i++
      continue
    }
    let j = i
    let flips = 0
    while (j < list.length && isBwFrame(list[j])) {
      if (j > i) {
        const diffLuma = Math.abs((Number(list[j].meanLuma) || 0) - (Number(list[j - 1].meanLuma) || 0))
        if (diffLuma >= 90) flips++
      }
      j++
    }
    if (flips >= 1 && j - i >= 2) {
      events.push({
        startFrame: i,
        endFrame: j - 1,
        durationFrames: j - i,
        polarityFlips: flips,
        effectId: 'bw-impact-strobe',
        logicalName: '黑白闪烁冲击动画',
        purpose: '用于提高鼓点/高潮处的视觉冲击力',
        params: {
          invertFlips: flips,
          suggestedBeatSync: true,
        },
      })
    }
    i = j
  }
  return events
}

/**
 * Identify rapid-motion bursts and fit an approximate easing formula & parameters.
 */
export function classifyFastMotionBursts(motionDeltas = [], fps = 30) {
  const deltas = Array.isArray(motionDeltas) ? motionDeltas.map(d => Math.max(0, Number(d) || 0)) : []
  if (deltas.length < 2) return []
  const mean = deltas.reduce((a, b) => a + b, 0) / deltas.length
  const threshold = Math.max(12, mean * 1.45)
  const safeFps = Math.max(1, Number(fps) || 30)

  const bursts = []
  let i = 0
  while (i < deltas.length) {
    if (deltas[i] < threshold) {
      i++
      continue
    }
    let j = i
    while (j < deltas.length && deltas[j] >= threshold * 0.8) j++
    const seg = deltas.slice(i, j)
    const peak = Math.max(...seg)
    const peakIdx = seg.indexOf(peak)
    const relPeak = seg.length > 1 ? peakIdx / (seg.length - 1) : 0.5
    let easing = 'linear'
    let formula = 'f(t) = t'
    if (relPeak <= 0.3) {
      easing = 'expo-out'
      formula = 'f(t) = 1 - 2^(-10 * t)'
    } else if (relPeak >= 0.7) {
      easing = 'ease-in-expo'
      formula = 'f(t) = 2^(10 * (t - 1))'
    } else {
      easing = 'cubic-bezier-silk'
      formula = 'cubic-bezier(0.22, 1, 0.36, 1)'
    }
    bursts.push({
      startFrame: i,
      endFrame: j - 1,
      durationSec: Number(((j - i) / safeFps).toFixed(3)),
      peakDelta: Number(peak.toFixed(2)),
      easing,
      formula,
      label: relPeak <= 0.3 ? '快入慢停爆发运动' : (relPeak >= 0.7 ? '蓄力加速冲击运动' : '丝滑曲线高速过渡'),
    })
    i = j
  }
  return bursts
}

/**
 * Produce a compact, low-token structured deep study report.
 */
export function buildDeepStudyReport({
  frameStats = [],
  sharpnessCurve = [],
  motionDeltas = [],
  fps = 30,
  audioMeta = null,
} = {}) {
  const blurEvents = detectBlurTransitions(sharpnessCurve)
  const strobeEvents = detectBwImpactStrobe(frameStats)
  const fastMotionBursts = classifyFastMotionBursts(motionDeltas, fps)

  const transitionLogic = []
  if (strobeEvents.length) transitionLogic.push('高潮/切点联动黑白闪烁冲击帧以放大情绪爆发')
  if (blurEvents.some(e => e.type === 'defocus-blur-in')) transitionLogic.push('利用虚化模糊调节完成空间/景深层次切换')
  if (fastMotionBursts.some(b => b.easing === 'expo-out')) transitionLogic.push('快入慢停爆发曲线避免匀速机械感与生硬 AI 运镜')

  return {
    ok: true,
    version: 'atomstudy-deep-v2',
    summary: {
      framesSampled: frameStats.length || motionDeltas.length || sharpnessCurve.length,
      blurTransitionCount: blurEvents.length,
      bwStrobeEventCount: strobeEvents.length,
      fastMotionBurstCount: fastMotionBursts.length,
      hasAudioAlignment: Boolean(audioMeta && Number.isFinite(Number(audioMeta.bpm))),
      depth3dStatus: 'requires-visual-model-or-depth-map',
      tokenSavingStrategy: 'first-mid-last-keyframe-sampling+compact-logic-json',
    },
    blurEvents,
    strobeEvents,
    fastMotionBursts,
    transitionLogic,
    audioSummary: audioMeta ? {
      bpm: audioMeta.bpm ?? null,
      key: audioMeta.key ?? null,
      loudnessLufs: clamp01(0) === 0 ? (audioMeta.loudnessLufs ?? null) : null,
    } : null,
  }
}

/**
 * Formats a deep study report as layered VIDEO.md (inspired by JuneYaooo/rea-video)
 * so AI agents read only the requested layer instead of dumping the full report into context.
 */
export function formatLayeredVideoMd(report = {}, {
  title = 'Untitled Reference Video',
  sourceUrl = '',
  includeLayers = ['summary', 'blur', 'strobe', 'motion', 'audio', 'remake'],
} = {}) {
  const layers = new Set(Array.isArray(includeLayers) ? includeLayers : ['summary'])
  const s = report?.summary || {}
  const lines = [`# VIDEO.md · ${title}`]
  if (sourceUrl) lines.push(`> Source: ${sourceUrl}`)
  lines.push('')

  if (layers.has('summary')) {
    lines.push('## [layer:summary]')
    lines.push(`- framesSampled: ${s.framesSampled ?? 0}`)
    lines.push(`- blurTransitions: ${s.blurTransitionCount ?? 0}`)
    lines.push(`- bwImpactStrobes: ${s.bwStrobeEventCount ?? 0}`)
    lines.push(`- fastMotionBursts: ${s.fastMotionBurstCount ?? 0}`)
    lines.push(`- hasAudioAlignment: ${Boolean(s.hasAudioAlignment)}`)
    lines.push(`- tokenStrategy: ${s.tokenSavingStrategy || 'layered-read'}`)
    lines.push('')
  }
  if (layers.has('blur') && Array.isArray(report?.blurEvents) && report.blurEvents.length) {
    lines.push('## [layer:blur]')
    for (const e of report.blurEvents) lines.push(`- f${e.frameIndex} ${e.type} (${e.label}) delta=${e.deltaNormalized}`)
    lines.push('')
  }
  if (layers.has('strobe') && Array.isArray(report?.strobeEvents) && report.strobeEvents.length) {
    lines.push('## [layer:strobe]')
    for (const e of report.strobeEvents) lines.push(`- f${e.startFrame}-f${e.endFrame} ${e.logicalName} flips=${e.polarityFlips}`)
    lines.push('')
  }
  if (layers.has('motion') && Array.isArray(report?.fastMotionBursts) && report.fastMotionBursts.length) {
    lines.push('## [layer:motion]')
    for (const b of report.fastMotionBursts) lines.push(`- f${b.startFrame}-f${b.endFrame} (${b.durationSec}s) ${b.easing}: \`${b.formula}\``)
    lines.push('')
  }
  if (layers.has('audio')) {
    lines.push('## [layer:audio]')
    lines.push(report?.summary?.hasAudioAlignment
      ? '- beatAlignment: available (suggest separate SFX track from BGM)'
      : '- beatAlignment: pending-audio-analysis')
    lines.push('')
  }
  if (layers.has('remake') && Array.isArray(report?.transitionLogic) && report.transitionLogic.length) {
    lines.push('## [layer:remake]')
    for (const item of report.transitionLogic) lines.push(`- ${item}`)
    lines.push('')
  }

  return {
    ok: true,
    format: 'VIDEO.md',
    includedLayers: [...layers],
    markdown: lines.join('\n').trim() + '\n',
  }
}
