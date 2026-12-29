/**
 * Third-party Reference Notice
 * - Reference: `transitions.dev`
 * - Referenced mechanism: Shared motion tokens (single source of truth) and parameterized CSS transition/pattern catalog structure
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no code, assets, trademarks, logos, or copy copied)
 * - Date: 2026-12-29
 */

export const MOTION_TOKENS = Object.freeze({
  durations: Object.freeze({
    cutFast: 0.08,
    cutMid: 0.1,
    cutMax: 0.12,
    micro: 0.18,
    enter: 0.36,
    exit: 0.16,
    morph: 0.42,
    streamCharMs: 90,
    streamStaggerMs: 30,
  }),
  easings: Object.freeze({
    crisp: 'cubic-bezier(0.2, 0.9, 0.2, 1)',
    snappy: 'cubic-bezier(0.16, 1, 0.3, 1)',
    gentle: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
    exit: 'cubic-bezier(0.4, 0, 1, 1)',
    overshoot: 'cubic-bezier(0.34, 1.32, 0.64, 1)',
  }),
  distances: Object.freeze({
    nudgePx: 8,
    risePx: 22,
    slidePx: 48,
    stackStepPx: 14,
  }),
  blur: Object.freeze({
    nonePx: 0,
    revealPx: 6,
    softPx: 12,
  }),
  scales: Object.freeze({
    subtle: 0.96,
    pop: 1.04,
    giant: 1.18,
  }),
  springs: Object.freeze({
    crisp: Object.freeze({ stiffness: 420, damping: 32, mass: 1 }),
    snappy: Object.freeze({ stiffness: 360, damping: 24, mass: 0.9 }),
    gentle: Object.freeze({ stiffness: 190, damping: 22, mass: 1.1 }),
    heavy: Object.freeze({ stiffness: 150, damping: 26, mass: 1.6 }),
  }),
})

export const DEFAULT_GATE_META = Object.freeze({
  cutDensityMinPerMin: 10,
  cutDensityMaxPerMin: 240,
  triColorRatioMin: 0.9,
  dualColorLock: true,
  keywordMinPx: 48,
  captionMinPx: 60,
  bottomSafeMinPx: 170,
  contrastMin: 4.5,
  exitToEntryMaxRatio: 0.5,
  exitEndOpacity: 0,
  driftPx: 0,
  infiniteFloatAllowed: false,
  maxElements: null,
})

function safeNum(val, fallback) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function sanitizeCssDuration(val, fallbackSec) {
  const n = safeNum(val, fallbackSec)
  const clamped = Math.max(0.02, Math.min(10, n))
  return `${Number(clamped.toFixed(3))}s`
}

function sanitizeCssPx(val, fallbackPx) {
  const n = safeNum(val, fallbackPx)
  const clamped = Math.max(-400, Math.min(400, n))
  return `${Number(clamped.toFixed(2))}px`
}

function sanitizeCssEasing(val, fallback) {
  const s = String(val || '').trim()
  if (/^cubic-bezier\(\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\)$/.test(s)) {
    return s
  }
  if (/^(?:ease|ease-in|ease-out|ease-in-out|linear|steps\(\d+,\s*(?:start|end)\))$/.test(s)) return s
  return fallback
}

function buildReducedFallback(id) {
  return `@media (prefers-reduced-motion: reduce) { .dsh-mp-${id} { animation: none !important; transition-duration: 0.01s !important; transform: none !important; filter: none !important; } }`
}

export const UI_MOTION_PATTERNS = Object.freeze([
  Object.freeze({
    id: 'flash-cut-burst',
    name: '连闪快切脉冲',
    category: 'distilled-rhythm',
    summary: '0.08–0.12s/切连闪 8–12 次，严格锁定配色避免频闪杂乱。',
    tokens: { cutMinSec: MOTION_TOKENS.durations.cutFast, cutMaxSec: MOTION_TOKENS.durations.cutMax, burstMin: 8, burstMax: 12, colorLock: true, easing: MOTION_TOKENS.easings.crisp },
    reducedMotionFallback: buildReducedFallback('flash-cut-burst'),
    gateMeta: { ...DEFAULT_GATE_META, triColorRatioMin: 0.95, dualColorLock: true, cutDensityMinPerMin: 20 },
    snippet(opts = {}) {
      const dur = sanitizeCssDuration(opts.durationSec ?? MOTION_TOKENS.durations.cutMid, 0.1)
      return `.dsh-mp-flash-cut-burst { transition: opacity ${dur} linear; opacity: 1; }\n.dsh-mp-flash-cut-burst.is-exit { opacity: 0; transition-duration: ${sanitizeCssDuration(Math.min(0.05, safeNum(opts.durationSec, 0.1) * 0.5), 0.05)}; }`
    },
  }),
  Object.freeze({
    id: 'keyword-morph',
    name: '关键词描边实心形变',
    category: 'distilled-type',
    summary: '描边 → 实心 → 拉伸 → 色块 morph，保持终态静止清晰。',
    tokens: { durationSec: MOTION_TOKENS.durations.morph, exitSec: MOTION_TOKENS.durations.exit, easing: MOTION_TOKENS.easings.snappy, scaleX: MOTION_TOKENS.scales.giant },
    reducedMotionFallback: buildReducedFallback('keyword-morph'),
    gateMeta: { ...DEFAULT_GATE_META, keywordMinPx: 64 },
    snippet(opts = {}) {
      const dur = sanitizeCssDuration(opts.durationSec ?? MOTION_TOKENS.durations.morph, 0.42)
      const ease = sanitizeCssEasing(opts.easing, MOTION_TOKENS.easings.snappy)
      return `@keyframes dsh-kf-keyword-morph { 0% { opacity: 0; transform: scaleX(0.92); letter-spacing: 0.08em; } 60% { opacity: 1; transform: scaleX(1.06); } 100% { opacity: 1; transform: scaleX(1); letter-spacing: 0em; } }\n.dsh-mp-keyword-morph { animation: dsh-kf-keyword-morph ${dur} ${ease} 1 forwards; }`
    },
  }),
  Object.freeze({
    id: 'white-void-collage',
    name: '留白拼贴（四元素上限）',
    category: 'distilled-layout',
    summary: '白底 + 1 实物 + 1 巨字 + 1 小字，严格限制画内不超过 4 个元素。',
    tokens: { durationSec: MOTION_TOKENS.durations.enter, exitSec: MOTION_TOKENS.durations.exit, easing: MOTION_TOKENS.easings.gentle, maxElements: 4 },
    reducedMotionFallback: buildReducedFallback('white-void-collage'),
    gateMeta: { ...DEFAULT_GATE_META, maxElements: 4, keywordMinPx: 72 },
    snippet(opts = {}) {
      const dur = sanitizeCssDuration(opts.durationSec ?? MOTION_TOKENS.durations.enter, 0.36)
      const rise = sanitizeCssPx(opts.risePx ?? MOTION_TOKENS.distances.risePx, 22)
      return `@keyframes dsh-kf-white-void-collage { 0% { opacity: 0; transform: translateY(${rise}); } 100% { opacity: 1; transform: translateY(0); } }\n.dsh-mp-white-void-collage { animation: dsh-kf-white-void-collage ${dur} ${MOTION_TOKENS.easings.gentle} 1 forwards; }`
    },
  }),
  Object.freeze({
    id: 'float-stack',
    name: '落位堆叠（轻过冲停稳）',
    category: 'distilled-layout',
    summary: '元素逐个落入堆叠，轻 overshoot 后完全停住，绝不无限漂浮。',
    tokens: { durationSec: MOTION_TOKENS.durations.enter, exitSec: MOTION_TOKENS.durations.exit, stepPx: MOTION_TOKENS.distances.stackStepPx, easing: MOTION_TOKENS.easings.overshoot, driftPx: 0 },
    reducedMotionFallback: buildReducedFallback('float-stack'),
    gateMeta: { ...DEFAULT_GATE_META, driftPx: 0, infiniteFloatAllowed: false },
    snippet(opts = {}) {
      const dur = sanitizeCssDuration(opts.durationSec ?? MOTION_TOKENS.durations.enter, 0.36)
      const step = sanitizeCssPx(opts.stepPx ?? MOTION_TOKENS.distances.stackStepPx, 14)
      return `@keyframes dsh-kf-float-stack { 0% { opacity: 0; transform: translateY(-${step}) scale(0.97); } 75% { opacity: 1; transform: translateY(2px) scale(1.01); } 100% { opacity: 1; transform: translateY(0) scale(1); } }\n.dsh-mp-float-stack { animation: dsh-kf-float-stack ${dur} ${MOTION_TOKENS.easings.overshoot} 1 forwards; }`
    },
  }),
  Object.freeze({
    id: 'poster-grid',
    name: '海报网格骨架',
    category: 'distilled-layout',
    summary: '网格骨架 + 关键词巨字 + 实拍窗 + 小字说明的秩序感构图。',
    tokens: { durationSec: MOTION_TOKENS.durations.enter, exitSec: MOTION_TOKENS.durations.exit, easing: MOTION_TOKENS.easings.crisp, slidePx: MOTION_TOKENS.distances.nudgePx },
    reducedMotionFallback: buildReducedFallback('poster-grid'),
    gateMeta: { ...DEFAULT_GATE_META, keywordMinPx: 56 },
    snippet(opts = {}) {
      const dur = sanitizeCssDuration(opts.durationSec ?? MOTION_TOKENS.durations.enter, 0.36)
      return `.dsh-mp-poster-grid { display: grid; gap: 12px; transition: transform ${dur} ${MOTION_TOKENS.easings.crisp}, opacity ${dur} ease-out; }`
    },
  }),
  Object.freeze({
    id: 'window-slide',
    name: '视窗滑入揭示',
    category: 'distilled-rhythm',
    summary: '裁切视窗横向/纵向滑入揭示主画面，退场时长不超过入场一半。',
    tokens: { durationSec: MOTION_TOKENS.durations.enter, exitSec: MOTION_TOKENS.durations.exit, slidePx: MOTION_TOKENS.distances.slidePx, easing: MOTION_TOKENS.easings.snappy },
    reducedMotionFallback: buildReducedFallback('window-slide'),
    gateMeta: { ...DEFAULT_GATE_META, exitToEntryMaxRatio: 0.5 },
    snippet(opts = {}) {
      const dur = sanitizeCssDuration(opts.durationSec ?? MOTION_TOKENS.durations.enter, 0.36)
      const slide = sanitizeCssPx(opts.slidePx ?? MOTION_TOKENS.distances.slidePx, 48)
      return `@keyframes dsh-kf-window-slide { 0% { opacity: 0; transform: translateX(${slide}); } 100% { opacity: 1; transform: translateX(0); } }\n.dsh-mp-window-slide { animation: dsh-kf-window-slide ${dur} ${MOTION_TOKENS.easings.snappy} 1 forwards; }`
    },
  }),
  Object.freeze({
    id: 'giant-type-mask',
    name: '巨字遮罩构图',
    category: 'distilled-type',
    summary: '巨字遮罩层与主体叠加，人物/主体占比控制在 20–30%。',
    tokens: { durationSec: MOTION_TOKENS.durations.morph, exitSec: MOTION_TOKENS.durations.exit, subjectRatioMin: 0.2, subjectRatioMax: 0.3, easing: MOTION_TOKENS.easings.crisp },
    reducedMotionFallback: buildReducedFallback('giant-type-mask'),
    gateMeta: { ...DEFAULT_GATE_META, keywordMinPx: 96 },
    snippet(opts = {}) {
      const dur = sanitizeCssDuration(opts.durationSec ?? MOTION_TOKENS.durations.morph, 0.42)
      return `@keyframes dsh-kf-giant-type-mask { 0% { opacity: 0; transform: scale(1.04); } 100% { opacity: 1; transform: scale(1); } }\n.dsh-mp-giant-type-mask { animation: dsh-kf-giant-type-mask ${dur} ${MOTION_TOKENS.easings.crisp} 1 forwards; }`
    },
  }),
  Object.freeze({
    id: 'single-accent',
    name: '全片单高饱和焦点',
    category: 'distilled-layout',
    summary: '中性基底 + 全片单一高饱和强调色，强化视觉锚点与对比度。',
    tokens: { durationSec: MOTION_TOKENS.durations.micro, exitSec: 0.09, easing: MOTION_TOKENS.easings.crisp, triColorRatioMin: 0.9 },
    reducedMotionFallback: buildReducedFallback('single-accent'),
    gateMeta: { ...DEFAULT_GATE_META, triColorRatioMin: 0.9, dualColorLock: true, contrastMin: 4.5 },
    snippet(opts = {}) {
      const dur = sanitizeCssDuration(opts.durationSec ?? MOTION_TOKENS.durations.micro, 0.18)
      return `.dsh-mp-single-accent { transition: color ${dur} ${MOTION_TOKENS.easings.crisp}, border-color ${dur} ${MOTION_TOKENS.easings.crisp}, opacity ${dur} ease-out; }`
    },
  }),
  Object.freeze({
    id: 'streaming-text',
    name: '逐字流式显现',
    category: 'ui-mechanism',
    summary: '90ms/字、相邻字错开 30ms，平滑显现无抖动。',
    tokens: { charDurationMs: MOTION_TOKENS.durations.streamCharMs, staggerMs: MOTION_TOKENS.durations.streamStaggerMs, easing: MOTION_TOKENS.easings.gentle },
    reducedMotionFallback: buildReducedFallback('streaming-text'),
    gateMeta: { ...DEFAULT_GATE_META },
    snippet(opts = {}) {
      const durSec = sanitizeCssDuration(safeNum(opts.charDurationMs, 90) / 1000, 0.09)
      return `@keyframes dsh-kf-streaming-text { 0% { opacity: 0; transform: translateY(4px); } 100% { opacity: 1; transform: translateY(0); } }\n.dsh-mp-streaming-text { animation: dsh-kf-streaming-text ${durSec} ${MOTION_TOKENS.easings.gentle} 1 forwards; }`
    },
  }),
  Object.freeze({
    id: 'blur-reveal',
    name: '轻模糊对焦揭示',
    category: 'ui-mechanism',
    summary: 'blur(6px) → blur(0) 柔和对焦显现，退场迅速归零。',
    tokens: { durationSec: MOTION_TOKENS.durations.enter, exitSec: MOTION_TOKENS.durations.exit, blurStartPx: MOTION_TOKENS.blur.revealPx, blurEndPx: MOTION_TOKENS.blur.nonePx, easing: MOTION_TOKENS.easings.snappy },
    reducedMotionFallback: buildReducedFallback('blur-reveal'),
    gateMeta: { ...DEFAULT_GATE_META },
    snippet(opts = {}) {
      const dur = sanitizeCssDuration(opts.durationSec ?? MOTION_TOKENS.durations.enter, 0.36)
      const blur = sanitizeCssPx(Math.max(0, opts.blurStartPx ?? MOTION_TOKENS.blur.revealPx), 6)
      return `@keyframes dsh-kf-blur-reveal { 0% { opacity: 0; filter: blur(${blur}); } 100% { opacity: 1; filter: blur(0px); } }\n.dsh-mp-blur-reveal { animation: dsh-kf-blur-reveal ${dur} ${MOTION_TOKENS.easings.snappy} 1 forwards; }`
    },
  }),
  Object.freeze({
    id: 'spring-personality',
    name: '性格化弹簧切换',
    category: 'ui-mechanism',
    summary: '按 crisp / snappy / gentle / heavy 性格预设切换刚度与阻尼。',
    tokens: { personalities: Object.keys(MOTION_TOKENS.springs), defaultPersonality: 'snappy', durationSec: MOTION_TOKENS.durations.enter, exitSec: MOTION_TOKENS.durations.exit },
    reducedMotionFallback: buildReducedFallback('spring-personality'),
    gateMeta: { ...DEFAULT_GATE_META },
    snippet(opts = {}) {
      const key = Object.prototype.hasOwnProperty.call(MOTION_TOKENS.springs, opts.personality) ? opts.personality : 'snappy'
      const ease = key === 'gentle' ? MOTION_TOKENS.easings.gentle : key === 'crisp' ? MOTION_TOKENS.easings.crisp : MOTION_TOKENS.easings.snappy
      const dur = sanitizeCssDuration(opts.durationSec ?? MOTION_TOKENS.durations.enter, 0.36)
      return `.dsh-mp-spring-personality[data-spring="${key}"] { transition: transform ${dur} ${ease}, opacity ${dur} ease-out; }`
    },
  }),
])

export function listMotionPatterns(filter = {}) {
  const cat = typeof filter?.category === 'string' && filter.category.trim() ? filter.category.trim() : null
  return UI_MOTION_PATTERNS.filter(p => !cat || p.category === cat)
}

export function getMotionPattern(id) {
  const key = String(id || '').trim()
  return UI_MOTION_PATTERNS.find(p => p.id === key) || null
}

export function validatePatternGate(patternOrConfig, overrides = {}) {
  const base = typeof patternOrConfig === 'string'
    ? getMotionPattern(patternOrConfig)
    : (patternOrConfig && typeof patternOrConfig === 'object' ? patternOrConfig : null)
  const gate = { ...DEFAULT_GATE_META, ...(base?.gateMeta || {}), ...(overrides && typeof overrides === 'object' ? overrides : {}) }
  const violations = []

  const triColorRatio = safeNum(gate.triColorRatio ?? 0.95, NaN)
  if (!Number.isFinite(triColorRatio) || triColorRatio < safeNum(gate.triColorRatioMin, 0.9)) {
    violations.push(`triColorRatio ${triColorRatio} < min ${gate.triColorRatioMin}`)
  }
  const keywordPx = safeNum(gate.keywordPx ?? gate.keywordMinPx, NaN)
  if (!Number.isFinite(keywordPx) || keywordPx < safeNum(gate.keywordMinPx, 48)) {
    violations.push(`keywordPx ${keywordPx} < min ${gate.keywordMinPx}`)
  }
  const captionPx = safeNum(gate.captionPx ?? gate.captionMinPx, NaN)
  if (!Number.isFinite(captionPx) || captionPx < safeNum(gate.captionMinPx, 60)) {
    violations.push(`captionPx ${captionPx} < min ${gate.captionMinPx}`)
  }
  const bottomSafePx = safeNum(gate.bottomSafePx ?? gate.bottomSafeMinPx, NaN)
  if (!Number.isFinite(bottomSafePx) || bottomSafePx < safeNum(gate.bottomSafeMinPx, 170)) {
    violations.push(`bottomSafePx ${bottomSafePx} < min ${gate.bottomSafeMinPx}`)
  }
  const contrastRatio = safeNum(gate.contrastRatio ?? gate.contrastMin, NaN)
  if (!Number.isFinite(contrastRatio) || contrastRatio < safeNum(gate.contrastMin, 4.5)) {
    violations.push(`contrastRatio ${contrastRatio} < min ${gate.contrastMin}`)
  }
  if (gate.entryDurationSec !== undefined && gate.exitDurationSec !== undefined) {
    const enterSec = safeNum(gate.entryDurationSec, 0)
    const exitSec = safeNum(gate.exitDurationSec, Infinity)
    if (enterSec <= 0 || exitSec > enterSec * safeNum(gate.exitToEntryMaxRatio, 0.5)) {
      violations.push(`exitDurationSec ${exitSec} > ${(enterSec * safeNum(gate.exitToEntryMaxRatio, 0.5)).toFixed(3)}`)
    }
  }
  if (safeNum(gate.exitEndOpacity, 0) !== 0) {
    violations.push(`exitEndOpacity ${gate.exitEndOpacity} !== 0`)
  }
  if (safeNum(gate.driftPx, 0) !== 0) {
    violations.push(`driftPx ${gate.driftPx} !== 0 (must settle without drifting)`)
  }
  if (gate.infiniteFloat === true) {
    violations.push('infiniteFloat is forbidden (must settle after landing)')
  }
  if (gate.maxElements !== null && gate.maxElements !== undefined && gate.elementCount !== undefined) {
    if (safeNum(gate.elementCount, Infinity) > safeNum(gate.maxElements, 4)) {
      violations.push(`elementCount ${gate.elementCount} > maxElements ${gate.maxElements}`)
    }
  }
  if (gate.cutDensityPerMin !== undefined) {
    const d = safeNum(gate.cutDensityPerMin, NaN)
    if (!Number.isFinite(d) || d < safeNum(gate.cutDensityMinPerMin, 10) || d > safeNum(gate.cutDensityMaxPerMin, 240)) {
      violations.push(`cutDensityPerMin ${d} out of [${gate.cutDensityMinPerMin}, ${gate.cutDensityMaxPerMin}]`)
    }
  }

  return { ok: violations.length === 0, violations, checked: gate }
}

export function buildPatternCss(id, opts = {}) {
  const pattern = getMotionPattern(id)
  if (!pattern) throw new Error(`Unknown motion pattern: ${String(id || '')}`)
  return `${pattern.snippet(opts)}\n${pattern.reducedMotionFallback}`
}

export function buildAllPatternsCss() {
  return UI_MOTION_PATTERNS.map(p => `/* ${p.id}: ${p.name} */\n${p.snippet({})}\n${p.reducedMotionFallback}`).join('\n\n')
}
