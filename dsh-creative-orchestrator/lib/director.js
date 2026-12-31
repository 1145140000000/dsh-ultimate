import { buildAudioMotionPlan } from './audio-motion-director.js'
import { evaluateDirectorAssetGate } from './director-anchor-consumption.js'
import { computePacketDigest } from './packet-render-continuity.js'
export { assertPacketCandidateSelectable, classifyDirectorAsset } from './director-anchor-consumption.js'

const cap = (value, max = 5000) => String(value ?? '').slice(0, max)
const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

function hashDirectorSeed(input) {
  const s = String(input ?? 'dsh-director-v2')
  let h = 2166136261 >>> 0
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function computeDirectorPlanDigest(plan) {
  if (!plan || typeof plan !== 'object') return '00000000'
  const core = {
    schemaVersion: plan.schemaVersion || 2,
    title: String(plan.title || ''),
    genre: String(plan.genre || ''),
    fps: Number(plan.rendererContract?.fps || 0),
    frames: Number(plan.rendererContract?.frames || 0),
    shots: Array.isArray(plan.shots)
      ? plan.shots.map(s => ({
          id: s.id,
          startFrame: s.startFrame,
          endFrameExclusive: s.endFrameExclusive,
          mode: s.visualGrammar?.mode || '',
          layoutZone: s.visualGrammar?.layoutZone || '',
          transition: s.transition || '',
        }))
      : [],
  }
  return hashDirectorSeed(JSON.stringify(core)).toString(16).padStart(8, '0')
}

const VISUAL_GRAMMAR = [
  { mode: 'hero-typography', composition: 'asymmetric-type-led', backgroundFamily: 'graphic-field', subjectTreatment: 'type-as-subject', paletteRole: 'high-contrast-editorial', scale: 'wide-to-tight', layoutZone: 'left-heavy' },
  { mode: 'macro-object', composition: 'off-center-macro', backgroundFamily: 'photographic-texture', subjectTreatment: 'single-tactile-object', paletteRole: 'material-color', scale: 'extreme-close-up', layoutZone: 'right-heavy' },
  { mode: 'spatial-diagram', composition: 'structured-spatial-map', backgroundFamily: 'diagram-space', subjectTreatment: 'relationship-and-geometry', paletteRole: 'limited-functional-color', scale: 'wide', layoutZone: 'center-anchor' },
  { mode: 'full-bleed-footage', composition: 'cinematic-full-frame', backgroundFamily: 'location-footage', subjectTreatment: 'environment-and-human-scale', paletteRole: 'natural-scene-color', scale: 'establishing', layoutZone: 'full-bleed-lower-third' },
  { mode: 'split-screen', composition: 'comparative-panels', backgroundFamily: 'paired-image-fields', subjectTreatment: 'contrast-or-before-after', paletteRole: 'two-state-contrast', scale: 'medium', layoutZone: 'split-50-50' },
  { mode: 'negative-space', composition: 'quiet-off-center', backgroundFamily: 'tonal-atmosphere', subjectTreatment: 'single-emotional-anchor', paletteRole: 'restrained-monochrome', scale: 'wide', layoutZone: 'diagonal-flow' },
  { mode: 'data-visualization', composition: 'editorial-data-layout', backgroundFamily: 'information-space', subjectTreatment: 'measurable-evidence', paletteRole: 'semantic-data-color', scale: 'medium-to-wide', layoutZone: 'top-banner-bottom-stage' },
  { mode: 'kinetic-montage', composition: 'rhythmic-multi-plane', backgroundFamily: 'multi-source-footage', subjectTreatment: 'progressive-detail-sequence', paletteRole: 'motivated-color-shifts', scale: 'varied', layoutZone: 'grid-matrix' },
  { mode: 'timeline-progression', composition: 'horizontal-causal-track', backgroundFamily: 'chronology-canvas', subjectTreatment: 'stepwise-state-evolution', paletteRole: 'sequential-accent', scale: 'wide-to-medium', layoutZone: 'top-banner-bottom-stage' },
  { mode: 'isometric-architecture', composition: 'layered-axonometric', backgroundFamily: 'structural-blueprint', subjectTreatment: 'system-layers-and-flow', paletteRole: 'cool-technical-contrast', scale: 'medium-wide', layoutZone: 'diagonal-flow' },
  { mode: 'annotated-callout', composition: 'focal-anchor-with-leaders', backgroundFamily: 'editorial-paper', subjectTreatment: 'deconstructed-specimen', paletteRole: 'warm-ink-accent', scale: 'close-up', layoutZone: 'left-heavy' },
  { mode: 'contrast-before-after', composition: 'asymmetric-tension-frame', backgroundFamily: 'dual-tonal-field', subjectTreatment: 'problem-versus-resolution', paletteRole: 'polarized-duotone', scale: 'medium', layoutZone: 'split-50-50' },
]

const DEFAULT_BEATS = [
  { name: '引入', ratio: 0.14, job: '建立情绪与问题' },
  { name: '展开', ratio: 0.24, job: '引入核心概念与视觉隐喻' },
  { name: '深入', ratio: 0.28, job: '用过程、证据或冲突推进叙事' },
  { name: '转折', ratio: 0.20, job: '改变尺度或视角，形成记忆点' },
  { name: '收束', ratio: 0.14, job: '给出结论并留下余韵' },
]

const LONG_FORM_BEATS_8 = [
  { name: '引入·悬念开场', ratio: 0.10, job: '以具象场景或核心问题建立第一视觉锚点' },
  { name: '背景·现状拆解', ratio: 0.12, job: '用空间关系或对比图解交代背景与痛点' },
  { name: '概念·核心隐喻', ratio: 0.14, job: '引入核心概念与可感知的视觉隐喻主体' },
  { name: '证据·数据与机制', ratio: 0.15, job: '以可量化的图表、刻度或因果流程推进说服力' },
  { name: '展开·多维视角', ratio: 0.14, job: '切换构图分区与景别，展示局部细节与全局联系' },
  { name: '冲突·边界与反转', ratio: 0.13, job: '通过分屏对照或尺度突变制造叙事转折' },
  { name: '升华·系统重构', ratio: 0.12, job: '聚合前序线索，呈现完整结构或新视角' },
  { name: '收束·留白余韵', ratio: 0.10, job: '收敛信息密度，以克制主焦点与结论收尾' },
]

const LONG_FORM_BEATS_12 = [
  { name: '序幕·视觉锚点', ratio: 0.07, job: '用强对比主视觉或真实质感建立开场记忆点' },
  { name: '破题·核心矛盾', ratio: 0.08, job: '抛出关键问题并点明当前局限' },
  { name: '脉络·空间定位', ratio: 0.09, job: '用结构图解建立整体坐标系与模块关系' },
  { name: '实境·尺度感知', ratio: 0.09, job: '切入环境/全画幅视角，避免纯文字卡片疲劳' },
  { name: '对照·差异凸显', ratio: 0.09, job: '通过双栏/前后对比呈现关键分歧' },
  { name: '沉淀·单点聚焦', ratio: 0.08, job: '用大留白与单一情绪锚点给观众呼吸空间' },
  { name: '实证·数据趋势', ratio: 0.09, job: '以动态图表与坐标刻度展示可核查证据' },
  { name: '推进·快节奏蒙太奇', ratio: 0.08, job: '用多平面细节序列加速叙事推进' },
  { name: '演进·时间轴因果', ratio: 0.09, job: '沿时间/因果轨道展示状态如何逐步变化' },
  { name: '解构·系统剖面', ratio: 0.08, job: '用分层轴测或结构剖面揭示内部机制' },
  { name: '聚焦·关键标注', ratio: 0.08, job: '特写关键细节并配合精准引线标注' },
  { name: '终章·对比收束', ratio: 0.08, job: '完成前后呼应，收敛至清晰结论' },
]

function selectDefaultBeats(durationSec) {
  if (durationSec >= 120) return LONG_FORM_BEATS_12
  if (durationSec >= 90) return LONG_FORM_BEATS_8
  return DEFAULT_BEATS
}

function buildInternalChanges(beat, beatDurationSec) {
  if (Array.isArray(beat?.visualChangePlan) && beat.visualChangePlan.length) {
    return beat.visualChangePlan.slice(0, 6).map((event, eventIndex) => ({
      atRatio: clamp(finite(event?.atRatio, (eventIndex + 1) / 3), 0.05, 0.95),
      action: cap(event?.action || '改变主体尺度或构图关系', 120),
      reason: cap(event?.reason || '重新分配观众注意力', 160),
    }))
  }
  if (beatDurationSec >= 12) {
    return [
      { atRatio: 0.18, action: '建立一级视觉主体与空间坐标', reason: '确立本镜非文字卡片的核心观察对象' },
      { atRatio: 0.45, action: '切换信息层级：展开二级支撑图解或数据标注', reason: '推动叙事因果，防止静止停留' },
      { atRatio: 0.72, action: '改变景别尺度或构图重心偏移', reason: '在长镜头后半段重新分配观众注意力' },
      { atRatio: 0.90, action: '收敛次级元素并预告下一镜运动方向', reason: '为跨镜转场建立连续动势' },
    ]
  }
  return [
    { atRatio: 0.28, action: '建立主体与空间关系', reason: '让观众识别本镜头的视觉对象' },
    { atRatio: 0.68, action: '改变尺度、信息层级或运动方向', reason: '避免长时间停留在同一视觉状态' },
  ]
}


const GENRE_AFFINITY = {
  'music-mv': { 'hero-typography': 18, 'kinetic-montage': 22, 'negative-space': 20, 'contrast-before-after': 14, 'macro-object': 16, 'full-bleed-footage': 18, 'split-screen': 10, 'spatial-diagram': -10, 'data-visualization': -28, 'timeline-progression': -24, 'isometric-architecture': -22, 'annotated-callout': -12 },
  'lyric-mv': { 'hero-typography': 22, 'kinetic-montage': 24, 'negative-space': 22, 'contrast-before-after': 16, 'macro-object': 12, 'full-bleed-footage': 16, 'split-screen': 12, 'spatial-diagram': -15, 'data-visualization': -32, 'timeline-progression': -28, 'isometric-architecture': -28, 'annotated-callout': -16 },
  'anime-pv': { 'kinetic-montage': 24, 'full-bleed-footage': 22, 'split-screen': 16, 'contrast-before-after': 18, 'negative-space': 16, 'hero-typography': 14, 'macro-object': 14, 'isometric-architecture': -14, 'data-visualization': -28, 'timeline-progression': -20 },
  'product': { 'macro-object': 24, 'annotated-callout': 22, 'contrast-before-after': 20, 'hero-typography': 16, 'split-screen': 16, 'full-bleed-footage': 18, 'isometric-architecture': 12, 'data-visualization': 8, 'negative-space': 10 },
  'explainer': { 'spatial-diagram': 24, 'isometric-architecture': 20, 'data-visualization': 20, 'annotated-callout': 18, 'timeline-progression': 18, 'split-screen': 14, 'contrast-before-after': 14, 'hero-typography': 10 },
  'code-demo': { 'isometric-architecture': 24, 'spatial-diagram': 22, 'annotated-callout': 20, 'split-screen': 18, 'data-visualization': 16, 'timeline-progression': 14, 'contrast-before-after': 14 },
  'general': { 'hero-typography': 12, 'spatial-diagram': 12, 'full-bleed-footage': 14, 'macro-object': 10, 'contrast-before-after': 12, 'data-visualization': 10, 'kinetic-montage': 10, 'negative-space': 10, 'annotated-callout': 10, 'isometric-architecture': 10, 'split-screen': 10, 'timeline-progression': 8 },
}

export function inferDirectorGenre(topic = '', input = {}) {
  const explicit = String(input?.genre || '').trim().toLowerCase()
  if (explicit && GENRE_AFFINITY[explicit]) return explicit
  const text = `${topic} ${input?.style || ''} ${input?.mood || ''}`.toLowerCase()
  if (/歌词|lyric|vocaloid|mv|音乐|bgm|单曲|remix/.test(text)) return 'lyric-mv'
  if (/anime|动漫|pv|二次元|番剧|角色|立绘/.test(text)) return 'anime-pv'
  if (/产品|发布|硬件|手机|耳机|汽车|brand|product|launch/.test(text)) return 'product'
  if (/代码|架构|sdk|api|插件|工程|cli|code|harness|system/.test(text)) return 'code-demo'
  if (/科普|教程|原理|解析|报告|数据|explainer|tutorial/.test(text)) return 'explainer'
  return 'general'
}

export function selectSemanticVisualGrammar(beat = {}, index = 0, context = {}) {
  const genre = context.genre || 'general'
  const affinity = GENRE_AFFINITY[genre] || GENRE_AFFINITY.general
  const text = `${beat?.name || ''} ${beat?.job || ''} ${beat?.metaphor || ''} ${beat?.visualTask || ''}`.toLowerCase()
  const hasFootage = Boolean(beat?.hasFootage || beat?.imageDataUri || beat?.mediaUri || context.hasFootage)
  const hasMetrics = Array.isArray(beat?.metrics) && beat.metrics.length > 0
  const usedCounts = context.usedCounts || new Map()
  const prev = context.prevGrammar || null
  const prev2 = context.prev2Grammar || null
  const hasCustomSeed = context.seed !== undefined && context.seed !== null && context.seed !== ''

  const scored = VISUAL_GRAMMAR.map((g, gIdx) => {
    let score = affinity[g.mode] ?? 6
    const reasons = [`genre:${genre}`]
    if (g.mode === 'full-bleed-footage') {
      if (hasFootage) { score += 26; reasons.push('footage-bound') }
      else if (genre !== 'general') { score -= 45; reasons.push('no-footage-penalty') }
      else if (/环境|实境|场景|尺度|景别|具象|establishing|location/.test(text)) { score += 16; reasons.push('scene-scale-cue') }
    }
    if (g.mode === 'data-visualization' && (hasMetrics || /数据|指标|对比|趋势|比例|百分比|增长|评测|score|metric|fps/.test(text))) {
      score += 24; reasons.push('metric-evidence')
    }
    if (g.mode === 'timeline-progression' && /时间|演进|步骤|阶段|历史|路线|timeline|phase|step/.test(text)) {
      score += 22; reasons.push('chronology-cue')
    }
    if ((g.mode === 'isometric-architecture' || g.mode === 'spatial-diagram') && /架构|系统|分层|空间|关系|模块|管线|3d|layer|pipeline|node/.test(text)) {
      score += 22; reasons.push('structural-cue')
    }
    if ((g.mode === 'contrast-before-after' || g.mode === 'split-screen') && /对比|反转|冲突|前后|分屏|差异|矛盾|vs|before|after/.test(text)) {
      score += 22; reasons.push('contrast-cue')
    }
    if ((g.mode === 'macro-object' || g.mode === 'annotated-callout') && /特写|材质|细节|标注|解构|物体|主体|主角|specimen|macro|detail/.test(text)) {
      score += 20; reasons.push('detail-cue')
    }
    if (g.mode === 'negative-space' && /留白|余韵|沉淀|呼吸|情绪|收束|quiet|outro/.test(text)) {
      score += 20; reasons.push('breathing-space')
    }
    if (g.mode === 'kinetic-montage' && /快切|蒙太奇|序列|节奏|高潮|多维|montage|hypercut|climax/.test(text)) {
      score += 20; reasons.push('montage-cue')
    }
    if (g.mode === 'hero-typography' && (index === 0 || /破题|序幕|开场|标题|宣言|hook|intro|title/.test(text))) {
      score += 18; reasons.push('opener-typography')
    }

    if (prev?.mode === g.mode) score -= 60
    if (prev?.backgroundFamily === g.backgroundFamily) score -= 20
    if (prev?.layoutZone === g.layoutZone) score -= 10
    if (prev2?.mode === g.mode) score -= 28
    if (prev2?.layoutZone === g.layoutZone) score -= 12
    if (prev2?.backgroundFamily === g.backgroundFamily) score -= 10
    const count = usedCounts.get(g.mode) || 0
    score -= count * 40
    if (hasCustomSeed) {
      const tieJitter = (hashDirectorSeed(`${context.seed}:${index}:${g.mode}`) % 7) - 3
      score += tieJitter
    }

    return { g, gIdx, score, reasons }
  })

  scored.sort((a, b) => b.score - a.score || a.gIdx - b.gIdx)
  const winner = scored[0]
  usedCounts.set(winner.g.mode, (usedCounts.get(winner.g.mode) || 0) + 1)
  return {
    ...winner.g,
    selectionReason: winner.reasons.join('+'),
  }
}

const SEMANTIC_TRANSITIONS = [
  'scale-match-push',
  'polarity-cut',
  'spatial-pan-bridge',
  'cross-dissolve-breath',
  'split-wipe-contrast',
  'whip-pan-focus',
]

function selectSemanticTransition(prevGrammar, curGrammar, prevTransition, index) {
  let candidate = 'spatial-pan-bridge'
  if (index === 0) candidate = 'opacity-fade-in'
  else if (curGrammar?.mode === 'split-screen' || curGrammar?.mode === 'contrast-before-after') candidate = 'split-wipe-contrast'
  else if (curGrammar?.mode === 'negative-space') candidate = 'cross-dissolve-breath'
  else if (curGrammar?.mode === 'kinetic-montage') candidate = 'whip-pan-focus'
  else if (prevGrammar?.scale !== curGrammar?.scale) candidate = 'scale-match-push'
  else if (prevGrammar?.paletteRole !== curGrammar?.paletteRole) candidate = 'polarity-cut'

  if (candidate === prevTransition) {
    const alt = SEMANTIC_TRANSITIONS.find(t => t !== prevTransition)
    return alt || 'scale-match-push'
  }
  return candidate
}

function normalizeBeats(input, totalFrames, fps) {
  const durationSec = totalFrames / fps
  const genre = inferDirectorGenre(input.topic || input.goal || '', input)
  const hasFootage = Boolean(input.hasFootage || (Array.isArray(input.assets) && input.assets.length > 0))
  const usedCounts = new Map()
  let prevGrammar = null
  let prev2Grammar = null
  let prevTransition = null
  const raw = Array.isArray(input.beats) && input.beats.length ? input.beats : selectDefaultBeats(durationSec)
  const rawWeight = raw.reduce((sum, b) => sum + Math.max(0, finite(b?.ratio, 0)), 0) || 1
  const beats = raw.slice(0, Math.min(24, totalFrames)).map((beat, index) => {
    const ratio = Math.max(0, finite(beat?.ratio, 0))
    const estDurationSec = durationSec * (ratio / rawWeight)
    const baseGrammar = selectSemanticVisualGrammar(beat, index, { genre, hasFootage, usedCounts, prevGrammar, prev2Grammar, seed: input.seed })
    const supplied = beat?.visualGrammar && typeof beat.visualGrammar === 'object' ? beat.visualGrammar : {}
    const visualGrammar = Object.fromEntries(Object.keys(baseGrammar).map(key => [key, cap(supplied[key] || baseGrammar[key], 120)]))
    const chosenTransition = beat?.transition
      ? cap(beat.transition, 100)
      : selectSemanticTransition(prevGrammar, visualGrammar, prevTransition, index)
    prev2Grammar = prevGrammar
    prevGrammar = visualGrammar
    prevTransition = chosenTransition
    const suppliedHierarchy = beat?.infoHierarchy && typeof beat.infoHierarchy === 'object' ? beat.infoHierarchy : {}
    const infoHierarchy = {
      primaryFocal: cap(suppliedHierarchy.primaryFocal || visualGrammar.subjectTreatment, 100),
      secondarySupport: cap(suppliedHierarchy.secondarySupport || beat?.job || '支撑说明与因果注解', 140),
      tertiaryDetail: cap(suppliedHierarchy.tertiaryDetail || '刻度、引线与克制环境纹理', 120),
      layoutZone: cap(suppliedHierarchy.layoutZone || visualGrammar.layoutZone || 'center-anchor', 60),
    }
    return {
      name: cap(beat?.name || `段落${index + 1}`, 80),
      ratio,
      job: cap(beat?.job || '推进叙事', 240),
      metaphor: cap(beat?.metaphor || '以尺度/形状/运动表达信息', 160),
      cameraMove: cap(beat?.cameraMove || '仅在改变注意力或空间关系时运动', 160),
      transition: chosenTransition,
      visualGrammar,
      infoHierarchy,
      visualTask: cap(beat?.visualTask || beat?.job || '为本段叙事提供独立的视觉证据', 240),
      visualChangePlan: buildInternalChanges(beat, estDurationSec),
    }
  }).filter(beat => beat.ratio > 0)
  let fallbackUsed = false
  if (!beats.length) {
    fallbackUsed = true
    beats.push({ ...DEFAULT_BEATS[0], transition: 'opacity-fade-in', ratio: 1, visualGrammar: VISUAL_GRAMMAR[0], infoHierarchy: { primaryFocal: VISUAL_GRAMMAR[0].subjectTreatment, secondarySupport: DEFAULT_BEATS[0].job, tertiaryDetail: '克制辅助信息', layoutZone: VISUAL_GRAMMAR[0].layoutZone }, visualTask: DEFAULT_BEATS[0].job, visualChangePlan: buildInternalChanges(DEFAULT_BEATS[0], durationSec) })
  }
  if (beats.length > totalFrames) beats.length = totalFrames

  const weight = beats.reduce((sum, beat) => sum + beat.ratio, 0) || 1
  const distributable = Math.max(0, totalFrames - beats.length)
  const shares = beats.map((beat, index) => {
    const rawFrames = distributable * beat.ratio / weight
    return { index, frames: Math.floor(rawFrames), remainder: rawFrames - Math.floor(rawFrames) }
  })
  let left = distributable - shares.reduce((sum, share) => sum + share.frames, 0)
  for (const share of [...shares].sort((a, b) => b.remainder - a.remainder || a.index - b.index)) {
    if (left-- <= 0) break
    share.frames++
  }
  const normalized = beats.map((beat, index) => ({ ...beat, frames: 1 + shares[index].frames }))
  normalized.fallbackUsed = fallbackUsed
  return normalized
}

export function validateDirectorInput(input = {}) {
  const errors = []
  const warnings = []
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    errors.push({ code: 'INVALID_INPUT_OBJECT', field: 'input', message: 'director input must be a plain object' })
    return { ok: false, errors, warnings, failureModes: errors.map(e => e.code) }
  }
  if (input.durationSec !== undefined) {
    const d = Number(input.durationSec)
    if (!Number.isFinite(d) || d <= 0) {
      errors.push({ code: 'INVALID_DURATION', field: 'durationSec', actual: input.durationSec, message: 'durationSec must be a positive finite number' })
    } else if (d > 3600) {
      warnings.push({ code: 'DURATION_CLAMPED', field: 'durationSec', actual: d, clampedTo: 3600 })
    }
  }
  if (input.fps !== undefined) {
    const f = Number(input.fps)
    if (!Number.isFinite(f) || f <= 0) {
      errors.push({ code: 'INVALID_FPS', field: 'fps', actual: input.fps, message: 'fps must be a positive finite number' })
    } else if (f > 120) {
      warnings.push({ code: 'FPS_CLAMPED', field: 'fps', actual: f, clampedTo: 120 })
    }
  }
  if (input.beats !== undefined) {
    if (!Array.isArray(input.beats)) {
      errors.push({ code: 'INVALID_BEATS_TYPE', field: 'beats', message: 'beats must be an array' })
    } else if (input.beats.length === 0) {
      errors.push({ code: 'EMPTY_BEATS', field: 'beats', message: 'beats array must not be empty' })
    } else {
      const positiveCount = input.beats.filter(b => Number.isFinite(Number(b?.ratio)) && Number(b.ratio) > 0).length
      if (positiveCount === 0) {
        errors.push({ code: 'ZERO_WEIGHT_BEATS', field: 'beats', message: 'at least one beat must have positive ratio' })
      }
    }
  }
  if (input.naturalBoundariesSec !== undefined) {
    if (!Array.isArray(input.naturalBoundariesSec)) {
      warnings.push({ code: 'INVALID_BOUNDARIES_TYPE', field: 'naturalBoundariesSec' })
    } else {
      const dur = Number.isFinite(Number(input.durationSec)) && Number(input.durationSec) > 0 ? Number(input.durationSec) : 60
      const outOfRange = input.naturalBoundariesSec.filter(v => !Number.isFinite(Number(v)) || Number(v) <= 0 || Number(v) >= dur)
      if (outOfRange.length) warnings.push({ code: 'OUT_OF_RANGE_BOUNDARY', field: 'naturalBoundariesSec', count: outOfRange.length })
    }
  }
  if (Array.isArray(input.musicSections) && input.musicSections.length > 0) {
    const invalidRanges = input.musicSections.filter(s => {
      const st = Number.isSafeInteger(s?.startFrame) ? s.startFrame : Number(s?.startSec)
      const en = Number.isSafeInteger(s?.endFrameExclusive) ? s.endFrameExclusive : Number(s?.endSec)
      return !Number.isFinite(st) || !Number.isFinite(en) || en <= st
    })
    if (invalidRanges.length) {
      warnings.push({ code: 'INVALID_MUSIC_SECTION_RANGE', field: 'musicSections', count: invalidRanges.length })
    }
  }
  if (input.audioPlan && typeof input.audioPlan === 'object' && input.audioPlan.mode !== undefined) {
    const allowedAudio = new Set(['none', 'music', 'sfx', 'voice', 'music-sfx', 'music-voice', 'full'])
    if (!allowedAudio.has(input.audioPlan.mode)) {
      warnings.push({ code: 'UNKNOWN_AUDIO_MODE', field: 'audioPlan.mode', actual: input.audioPlan.mode })
    }
  }
  const failureModes = [...new Set([...errors.map(e => e.code), ...warnings.map(w => w.code)])]
  return { ok: errors.length === 0, errors, warnings, failureModes }
}

export function validateDirectorPlan(plan) {
  const errors = []
  const warnings = []
  if (!plan || typeof plan !== 'object') {
    errors.push({ code: 'INVALID_PLAN_OBJECT', message: 'plan must be an object' })
    return { ok: false, errors, warnings, failureModes: ['INVALID_PLAN_OBJECT'], diversityAudit: null }
  }
  const totalFrames = Number(plan.rendererContract?.frames)
  const shots = Array.isArray(plan.shots) ? plan.shots : []
  if (!shots.length) {
    errors.push({ code: 'EMPTY_SHOTS', message: 'plan.shots must not be empty' })
  } else {
    if (shots[0].startFrame !== 0) {
      errors.push({ code: 'FRAME_START_NONZERO', actual: shots[0].startFrame })
    }
    if (Number.isFinite(totalFrames) && shots[shots.length - 1].endFrameExclusive !== totalFrames) {
      errors.push({ code: 'FRAME_END_MISMATCH', actual: shots[shots.length - 1].endFrameExclusive, expected: totalFrames })
    }
    for (let i = 0; i < shots.length; i++) {
      if (shots[i].endFrameExclusive <= shots[i].startFrame) {
        errors.push({ code: 'ZERO_OR_NEGATIVE_SHOT_FRAMES', shotId: shots[i].id })
      }
      if (i > 0 && shots[i].startFrame !== shots[i - 1].endFrameExclusive) {
        errors.push({ code: 'FRAME_CONTINUITY_BROKEN', shotId: shots[i].id, prevEnd: shots[i - 1].endFrameExclusive, startFrame: shots[i].startFrame })
      }
    }
  }
  const workSegments = Array.isArray(plan.workSegments) ? plan.workSegments : []
  if (workSegments.some(seg => seg.editorialCut !== false || seg.workOnly !== true)) {
    errors.push({ code: 'WORK_SEGMENT_CONTRACT_VIOLATION' })
  }
  if (plan.rendererContract?.deterministic !== true) {
    errors.push({ code: 'NONDETERMINISTIC_RENDERER_CONTRACT' })
  }
  const diversityAudit = shots.length ? auditDirectorVisualDiversity(shots) : null
  if (diversityAudit?.verdict === 'fail') {
    warnings.push({ code: 'VISUAL_ROULETTE_GATE_FAILED', issues: diversityAudit.issues.map(i => i.code) })
  }
  if (plan.audioPlan?.mode === 'undecided') {
    errors.push({ code: 'AUDIO_GATE_UNDECIDED', message: 'audioPlan.mode must be explicitly set to an active audio mode or "none" (explicit mute) before passing P2' })
  }
  const failureModes = [...new Set([...errors.map(e => e.code), ...warnings.map(w => w.code)])]
  return { ok: errors.length === 0, errors, warnings, failureModes, diversityAudit }
}

function buildWorkSegments(totalFrames, fps, input = {}) {
  const targetSec = clamp(finite(input.segmentTargetSec, 20), 5, 24)
  const maxSec = clamp(finite(input.segmentMaxSec, 25), targetSec, 30)
  const targetFrames = Math.max(1, Math.round(targetSec * fps))
  const maxFrames = Math.max(targetFrames, Math.round(maxSec * fps))
  const boundaries = [...new Set((Array.isArray(input.naturalBoundariesSec) ? input.naturalBoundariesSec : [])
    .map(value => Math.round(finite(value, NaN) * fps))
    .filter(frame => Number.isSafeInteger(frame) && frame > 0 && frame < totalFrames))].sort((a, b) => a - b)
  const result = []
  let cursor = 0
  while (cursor < totalFrames) {
    const remaining = totalFrames - cursor
    if (remaining <= maxFrames) {
      result.push({ startFrame: cursor, endFrameExclusive: totalFrames, boundaryType: 'end' })
      break
    }
    const low = cursor + Math.max(1, Math.round(Math.min(8, targetSec * 0.4) * fps))
    const high = Math.min(totalFrames - 1, cursor + maxFrames)
    const candidates = boundaries.filter(frame => frame >= low && frame <= high)
    const natural = candidates.sort((a, b) => Math.abs(a - (cursor + targetFrames)) - Math.abs(b - (cursor + targetFrames)) || a - b)[0]
    const end = natural || Math.min(cursor + targetFrames, high)
    result.push({ startFrame: cursor, endFrameExclusive: end, boundaryType: natural ? 'natural' : 'checkpoint' })
    cursor = end
  }
  return result.map((segment, index) => ({
    id: `P${String(index + 1).padStart(2, '0')}`,
    ...segment,
    boundarySource: segment.boundaryType === 'natural' ? (input.naturalBoundarySource || 'caller-provided-candidate-not-verified') : 'planner-checkpoint',
    startSec: +(segment.startFrame / fps).toFixed(3),
    endSec: segment.endFrameExclusive === totalFrames ? finite(input.durationSec, totalFrames / fps) : +(segment.endFrameExclusive / fps).toFixed(3),
    frameRange: `[${segment.startFrame},${segment.endFrameExclusive})`,
    editorialCut: false,
    workOnly: true,
    checkpointRequired: segment.boundaryType === 'checkpoint',
    continuity: {
      preserveGlobalFrame: true,
      globalMusicPhaseOriginFrame: 0,
      localFrameFormula: 'localFrame = globalFrame - segment.startFrame',
      carry: ['parent-transform', 'camera-state', 'motion-phase', 'active-instance-ids', 'audio-pts'],
    },
  }))
}

function normalizeMusicSections(input, totalFrames, fps) {
  const allowed = new Set(['intro', 'verse', 'chorus', 'interlude', 'bridge', 'outro', 'unknown'])
  const supplied = Array.isArray(input.musicSections) ? input.musicSections : []
  if (!supplied.length) return [{
    id: 'M01', type: 'unknown', startFrame: 0, endFrameExclusive: totalFrames,
    confidence: 0, verification: 'not-reviewed', evidence: '未提供可核对的音乐章节证据',
    qualityPriority: 'normal',
  }]
  const rows = supplied.slice(0, 64).map((section, index) => {
    const start = Number.isSafeInteger(section?.startFrame) ? section.startFrame : Math.round(finite(section?.startSec, 0) * fps)
    const end = Number.isSafeInteger(section?.endFrameExclusive) ? section.endFrameExclusive : Math.round(finite(section?.endSec, 0) * fps)
    const type = allowed.has(section?.type) ? section.type : 'unknown'
    const startFrame = clamp(start, 0, totalFrames)
    const endFrameExclusive = clamp(end, 0, totalFrames)
    const confidence = clamp(finite(section?.confidence, 0), 0, 1)
    return {
      id: cap(section?.id || `M${String(index + 1).padStart(2, '0')}`, 40), type,
      startFrame, endFrameExclusive,
      confidence,
      verification: cap(section?.verification || 'not-reviewed', 40),
      evidence: cap(section?.evidence || '未提供章节判断依据', 300),
      qualityPriority: ['intro', 'interlude', 'chorus'].includes(type) ? 'enhanced' : 'normal',
    }
  }).filter(section => section.endFrameExclusive > section.startFrame)
  return rows.sort((a, b) => a.startFrame - b.startFrame || a.endFrameExclusive - b.endFrameExclusive)
}

function buildWorkflowGates(audioPlan) {
  const gates = [
    ['P0', 'brief', '立项简报与硬约束确认', 'user-confirmation'],
    ['P1', 'direction', '2–3 个可执行视觉方向中选择一个', 'user-selection'],
    ['P2', 'storyboard', '逐镜分镜、帧范围、声音 cue 与叙事任务确认', 'user-confirmation'],
    ['P3', 'assets', '素材来源、复用范围、字体与许可核对', 'asset-validation'],
    ['P4', 'prototype', '只渲染首镜真实视频，绑定预览版本等待明确肯定', 'version-bound-user-approval'],
    ['P5', 'production', '逐镜制作与同镜验证；不得越过未通过的首镜门禁量产', 'shot-level-validation'],
    ['P6', 'audio', audioPlan.mode === 'none' ? '确认静音交付并记录依据' : '按已确认 cue 表混音并测量响度/真峰', 'measured-audio-or-explicit-silence'],
    ['P7', 'release', '完整解码、帧率/帧数/PTS、QA、三轮审查与最终用户验收', 'technical-review-and-user-acceptance'],
  ]
  return gates.map(([id, key, title, evidence]) => {
    if (id === 'P2' && audioPlan.mode === 'undecided') {
      return { id, key, title, requiredEvidence: evidence, status: 'blocked', reason: 'AUDIO_GATE_UNDECIDED', audioGatePassed: false }
    }
    if (id === 'P6' && audioPlan.mode === 'none') {
      return { id, key, title, requiredEvidence: evidence, status: 'explicit-mute', explicitMute: true, audioGatePassed: false }
    }
    if (id === 'P6' && audioPlan.mode === 'undecided') {
      return { id, key, title, requiredEvidence: evidence, status: 'blocked', reason: 'AUDIO_GATE_UNDECIDED', audioGatePassed: false }
    }
    return { id, key, title, requiredEvidence: evidence, status: 'pending' }
  })
}

export function buildDirectorPlan(input = {}) {
  const inputValidation = validateDirectorInput(input)
  if (input?.strict === true && !inputValidation.ok) {
    return {
      ok: false,
      schemaVersion: 2,
      status: 'failed',
      errorCode: inputValidation.errors[0]?.code || 'INVALID_DIRECTOR_INPUT',
      errors: inputValidation.errors,
      warnings: inputValidation.warnings,
      failureModes: inputValidation.failureModes,
      planDigest: null,
    }
  }
  const safeInput = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const duration = clamp(finite(safeInput.durationSec, 60), 1, 3600)
  const fps = clamp(finite(safeInput.fps, 30), 1, 120)
  const totalFrames = Math.max(1, Math.round(duration * fps))
  const topic = cap(safeInput.topic || safeInput.goal || 'Untitled film', 180)
  const beatRows = normalizeBeats(safeInput, totalFrames, fps)
  let frameCursor = 0
  const shots = beatRows.map((beat, index) => {
    const startFrame = frameCursor
    frameCursor += beat.frames
    const endFrameExclusive = index === beatRows.length - 1 ? totalFrames : frameCursor
    return {
      id: `SC${String(index + 1).padStart(2, '0')}`,
      title: beat.name,
      startFrame,
      endFrameExclusive,
      startSec: +(startFrame / fps).toFixed(3),
      endSec: endFrameExclusive === totalFrames ? duration : +(endFrameExclusive / fps).toFixed(3),
      purpose: beat.job,
      visualMetaphor: beat.metaphor,
      cameraMove: beat.cameraMove,
      transition: beat.transition,
      visualGrammar: beat.visualGrammar,
      infoHierarchy: beat.infoHierarchy,
      visualTask: beat.visualTask,
      visualChangePlan: beat.visualChangePlan,
      narrativeReason: cap(safeInput.narrativeReasons?.[index] || beat.job, 240),
      audioCue: cap(safeInput.audioCues?.[index] || '未指定；需在分镜确认前决定', 240),
      deliverable: '确定性 SVG/HTML 场景与可测关键帧',
    }
  })
  const audioInput = safeInput.audioPlan && typeof safeInput.audioPlan === 'object' ? safeInput.audioPlan : {}
  const audioPlan = {
    mode: ['none', 'music', 'sfx', 'voice', 'music-sfx', 'music-voice', 'full'].includes(audioInput.mode) ? audioInput.mode : 'undecided',
    source: cap(audioInput.source || '未指定', 240),
    cues: Array.isArray(audioInput.cues) ? audioInput.cues.slice(0, 120).map(cue => ({
      atFrame: Number.isSafeInteger(cue?.atFrame) ? clamp(cue.atFrame, 0, totalFrames - 1) : null,
      event: cap(cue?.event || '', 160),
      visualLink: cap(cue?.visualLink || '', 160),
      levelDb: Number.isFinite(Number(cue?.levelDb)) ? clamp(Number(cue.levelDb), -60, 6) : null,
    })) : [],
    decisionGate: 'P2-before-storyboard-approval',
    loudnessTarget: audioInput.loudnessTarget ? cap(audioInput.loudnessTarget, 80) : null,
    note: audioInput.mode ? '音频方案由调用者提供，仍需在分镜门禁确认' : '未决定声音不代表静音；必须在分镜确认前明确选择',
  }
  const audioMotion = safeInput.audioAnalysis
    ? buildAudioMotionPlan({ audioAnalysis: safeInput.audioAnalysis, styleId: safeInput.motionStyle || 'restrained', fps, durationSec: duration, durationFrames: totalFrames, seed: safeInput.motionSeed || 'dsh-director' })
    : null
  const measuredCandidates = Array.isArray(safeInput.audioAnalysis?.analysis?.structuralCandidates)
    ? safeInput.audioAnalysis.analysis.structuralCandidates.map(item => Number(item.timeSec)).filter(value => Number.isFinite(value) && value > 0 && value < duration)
    : []
  const workBoundaries = [...new Set([...(Array.isArray(safeInput.naturalBoundariesSec) ? safeInput.naturalBoundariesSec : []), ...measuredCandidates])]
  const workSegments = buildWorkSegments(totalFrames, fps, { ...safeInput, naturalBoundariesSec: workBoundaries, naturalBoundarySource: measuredCandidates.length ? 'audio-feature-candidate-not-verified' : undefined, durationSec: duration })
  const musicSections = normalizeMusicSections(safeInput, totalFrames, fps)
  const genre = inferDirectorGenre(topic, safeInput)
  const plan = {
    schemaVersion: 2,
    title: topic,
    genre,
    assetPipelineContract: {
      workflow: 'fetch-or-generate-media -> cutout-rgba -> 3d-stage-or-compositor',
      fullBleedRequiresBoundMedia: true,
    },
    rendererContract: {
      pureFunction: 'window.renderAt(t)', fps, frames: totalFrames,
      deterministic: true,
      forbidden: ['Math.random()', 'Date.now()'],
      clock: 'frame-index-driven; segment-local time must retain global frame/music phase',
    },
    storyArc: shots.map(shot => shot.title),
    shots,
    workSegments,
    musicSections,
    audioPlan,
    audioMotion: audioMotion?.ok ? audioMotion : null,
    audioMotionStatus: audioMotion ? audioMotion.status || 'unavailable' : 'not-provided',
    productionGates: {
      order: ['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'],
      gates: buildWorkflowGates(audioPlan),
      prototypeShotId: shots[0]?.id || null,
      bulkProductionBlockedUntil: 'P4-explicit-user-approval-for-current-render-version',
      userApprovalMustBind: ['renderVersion', 'segmentId', 'shotId', 'approvalText'],
      machineChecksCannotImplyUserApproval: true,
    },
    qualityPlan: [
      '镜头目标覆盖率与帧范围连续性', '字幕/歌词碰撞与原尺寸细节',
      '画面亮度、暗部层次与色彩标签', '帧间冻结/突变/PTS 与音画同步',
      '首镜真实视频打样与版本绑定用户确认', '三轮原片/最新输出对照与同窗回归',
      '真实渲染产物与编码/音频测量证据',
    ],
    performancePlan: {
      baselineRequired: true,
      repeats: 3,
      report: ['wallMs', 'stageDurations', 'peakMemoryBytes', 'framesPerSecond', 'outputBytes'],
      compareBy: ['inputHash', 'rendererVersion', 'resolution', 'fps', 'qualitySettings'],
      memoryBuffersMustBeBounded: true,
      backpressureRequired: true,
      noQualityDowngradeWithoutRecordedDeviation: true,
    },
    assumptions: [
      '这是可执行的保守导演初稿，不是模型已参与或媒体已被观察的证明',
      '未提供的音乐章节标记为 unknown；不得仅凭无人声推断 interlude',
      'workSegments 是制作/上下文检查点，不自动形成剪辑切点',
      '声音计划必须在分镜确认前明确；未指定不等于静音',
      '音频驱动的动效控制只使用可追溯 BPM/频谱特征；结构变化候选不是音乐章节或剪辑点',
    ],
    status: 'draft',
  }
  const planValidation = validateDirectorPlan(plan)
  const planDigest = computeDirectorPlanDigest(plan)
  plan.planDigest = planDigest
  plan.determinism = {
    seed: safeInput.seed ?? 'dsh-director-v2',
    planDigest,
  }
  plan.antiRouletteGate = planValidation.diversityAudit
  const degradations = []
  if (beatRows.fallbackUsed) {
    degradations.push({ source: 'director', code: 'BEATS_FALLBACK_USED', reason: 'fallback-beats-applied', fallback: 'default-beat-template' })
  }
  if (!inputValidation.ok) {
    degradations.push({ source: 'director', code: 'INPUT_VALIDATION_FAILED', reason: inputValidation.errors.join('; ') || 'invalid-input', fallback: 'best-effort-plan' })
  }
  plan.degradations = degradations
  plan.validation = {
    ok: inputValidation.ok && planValidation.ok,
    degraded: !inputValidation.ok || Boolean(beatRows.fallbackUsed),
    errors: [...inputValidation.errors, ...planValidation.errors],
    warnings: [...inputValidation.warnings, ...planValidation.warnings],
    failureModes: [...new Set([...inputValidation.failureModes, ...planValidation.failureModes])],
  }
  return plan
}

/** Deterministic storyboard audit. This validates the planned grammar, not rendered pixels. */
export function auditDirectorVisualDiversity(shots = [], options = {}) {
  if (!Array.isArray(shots)) throw new TypeError('shots must be an array')
  const minDistinctModes = Math.max(1, Math.min(8, Number(options.minDistinctModes) || Math.min(4, shots.length)))
  const maxConsecutiveSameMode = Math.max(1, Math.min(8, Number(options.maxConsecutiveSameMode) || 1))
  const issues = []
  const sequenceFor = key => shots.map(shot => String(shot?.visualGrammar?.[key] || '').trim()).filter(Boolean)
  const modes = sequenceFor('mode')
  const backgrounds = sequenceFor('backgroundFamily')
  const compositions = sequenceFor('composition')
  const layoutZones = shots.map(shot => String(shot?.infoHierarchy?.layoutZone || shot?.visualGrammar?.layoutZone || '').trim()).filter(Boolean)
  const distinctModes = new Set(modes)
  const longestConsecutiveRun = values => {
    let longest = 0, run = 0, previous = null
    for (const value of values) {
      run = value === previous ? run + 1 : 1
      longest = Math.max(longest, run)
      previous = value
    }
    return longest
  }
  const countPingPongLoops = values => {
    let loops = 0
    for (let i = 3; i < values.length; i++) {
      if (values[i] === values[i - 2] && values[i - 1] === values[i - 3] && values[i] !== values[i - 1]) {
        loops++
      }
    }
    return loops
  }
  const longestRun = longestConsecutiveRun(modes)
  const longestBackgroundRun = longestConsecutiveRun(backgrounds)
  const longestCompositionRun = longestConsecutiveRun(compositions)
  const longestLayoutRun = longestConsecutiveRun(layoutZones)
  const pingPongModeLoops = countPingPongLoops(modes)
  const missing = shots.filter(shot => !shot?.visualTask || !shot?.visualGrammar?.mode || !shot?.visualChangePlan?.length).map(shot => shot?.id || 'unknown')
  if (shots.length >= 4 && distinctModes.size < minDistinctModes) issues.push({ code: 'VISUAL_MODE_VARIETY_LOW', severity: 'high', actual: distinctModes.size, required: minDistinctModes, repair: '为相邻段落更换主体处理、构图或媒介，不得只更换文字' })
  if (longestRun > maxConsecutiveSameMode) issues.push({ code: 'VISUAL_MODE_REPEAT_RUN', severity: 'high', actual: longestRun, allowed: maxConsecutiveSameMode, repair: '拆分连续同类镜头并改变视觉语法' })
  if (pingPongModeLoops > 0) issues.push({ code: 'PING_PONG_ROULETTE_LOOP', severity: 'high', actual: pingPongModeLoops, repair: '打破 A-B-A-B 乒乓轮换，插入第三种视觉语法与版面分区' })
  if (backgrounds.length >= 3 && longestBackgroundRun > 2) issues.push({ code: 'BACKGROUND_FAMILY_REPEAT_RUN', severity: 'high', actual: longestBackgroundRun, allowed: 2, repair: '更换真实场景、主体素材或信息空间；仅换文字和粒子颜色不算背景变化' })
  if (compositions.length >= 3 && longestCompositionRun > 2) issues.push({ code: 'COMPOSITION_REPEAT_RUN', severity: 'review', actual: longestCompositionRun, allowed: 2, repair: '改变主体位置、画面分区或观看尺度' })
  if (layoutZones.length >= 4 && (longestLayoutRun > 2 || new Set(layoutZones).size < Math.min(3, layoutZones.length))) {
    issues.push({ code: 'INFO_HIERARCHY_MONOTONY', severity: 'review', actual: { distinctZones: new Set(layoutZones).size, longestRun: longestLayoutRun }, repair: '轮换信息层级与版面分区（左重右轻、分屏对照、顶栏舞台、对角动线等），避免所有镜头居中对称' })
  }
  if (missing.length) issues.push({ code: 'VISUAL_TASK_INCOMPLETE', severity: 'high', shotIds: missing, repair: '为每镜补充视觉任务、视觉语法和镜内变化节点' })
  const durations = shots.map(shot => Math.max(0, Number(shot?.endSec) - Number(shot?.startSec))).filter(Number.isFinite)
  const totalDurationSec = durations.reduce((a, b) => a + b, 0)
  const avgDurationSec = durations.length ? Number((totalDurationSec / durations.length).toFixed(2)) : 0
  if (totalDurationSec >= 90 && avgDurationSec > 20) {
    issues.push({ code: 'SHOT_DENSITY_TOO_LOW', severity: 'review', actual: { totalDurationSec, shotCount: shots.length, averageShotDurationSec: avgDurationSec }, repair: '长视频（≥90s）单镜平均时长不宜超过 20s；请拆分为更多具象视觉段落并切换主体' })
  }
  const textParticleShots = shots.filter(shot => {
    const mode = String(shot?.visualGrammar?.mode || '').toLowerCase()
    const bg = String(shot?.visualGrammar?.backgroundFamily || '').toLowerCase()
    const subj = String(shot?.visualGrammar?.subjectTreatment || '').toLowerCase()
    return mode === 'hero-typography' || bg.includes('particle') || (subj === 'type-as-subject' && bg === 'graphic-field')
  })
  const textParticleRatio = shots.length ? Number((textParticleShots.length / shots.length).toFixed(3)) : 0
  if (shots.length >= 4 && textParticleShots.length / shots.length > 0.4) {
    issues.push({ code: 'TEXT_CARD_PARTICLE_OVERUSE', severity: 'high', actual: textParticleShots.length, total: shots.length, repair: '文字卡片与粒子背景占比过高；请替换为结构图解、数据图表、分屏对比、宏观特写或实境画面' })
  }
  const longShotsWithoutChanges = shots.filter(shot => Number(shot?.endSec) - Number(shot?.startSec) > 12 && (shot?.visualChangePlan?.length || 0) < 2).map(shot => shot.id)
  if (longShotsWithoutChanges.length) issues.push({ code: 'LONG_SHOT_WITHOUT_INTERNAL_CHANGE', severity: 'review', shotIds: longShotsWithoutChanges, repair: '为超过 12 秒的镜头设计至少两个有叙事动机的内部视觉变化' })
  return {
    schemaVersion: 1, scope: 'storyboard-metadata-only', shotCount: shots.length,
    distinctVisualModes: [...distinctModes], distinctVisualModeCount: distinctModes.size,
    longestConsecutiveModeRun: longestRun, longestConsecutiveBackgroundRun: longestBackgroundRun, longestConsecutiveCompositionRun: longestCompositionRun, longestConsecutiveLayoutRun: longestLayoutRun, pingPongModeLoops, textParticleRatio, averageShotDurationSec: avgDurationSec,
    issues, verdict: issues.some(item => item.severity === 'high') ? 'fail' : issues.length ? 'review' : 'pass',
    claims: { renderedPixelsInspected: false, assetsViewed: false, humanAestheticReview: false },
  }
}

function directorTokens(value) {
  return [...new Set(String(value || '').toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [])]
}

/** Match only against caller-supplied asset metadata; no unseen media is inferred. */
export function matchDirectorShotsToAssets(plan, assets = [], options = {}) {
  if (!Array.isArray(plan?.shots) || !Array.isArray(assets)) throw new TypeError('plan.shots and assets must be arrays')
  const validAssets = assets.filter(asset => asset && typeof asset.id === 'string' && asset.id.trim()).slice(0, 2000)
  const gate = evaluateDirectorAssetGate(validAssets, options?.anchorGate ?? null)
  const catalog = validAssets.map(asset => ({
    id: asset.id, kind: ['video', 'image'].includes(asset.kind) ? asset.kind : 'unknown',
    title: cap(asset.title || asset.id, 180), tags: Array.isArray(asset.tags) ? asset.tags.filter(x => typeof x === 'string').slice(0, 40) : [],
    description: cap(asset.description || '', 500), durationSec: Number.isFinite(asset.durationSec) ? asset.durationSec : null,
    uri: cap(asset.uri || '', 2048), license: cap(asset.license || '', 500),
    contentDigest: /^[0-9a-f]{64}$/i.test(String(asset.contentVerification?.verifiedDigest || '').replace(/^sha256:/i, ''))
      ? String(asset.contentVerification.verifiedDigest).replace(/^sha256:/i, '').toLowerCase()
      : (/^[0-9a-f]{64}$/i.test(String(asset.contentHash || '').replace(/^sha256:/i, ''))
        ? String(asset.contentHash).replace(/^sha256:/i, '').toLowerCase() : null),
  }))
  const matches = plan.shots.map(shot => {
    const queryTokens = new Set(directorTokens([shot.title, shot.purpose, shot.visualMetaphor].join(' ')))
    const scored = catalog.map(asset => {
      const metadata = new Set(directorTokens([asset.title, asset.description, ...asset.tags].join(' ')))
      const overlap = [...queryTokens].filter(token => metadata.has(token))
      const tagOverlap = asset.tags.filter(tag => queryTokens.has(tag.toLocaleLowerCase()))
      const score = queryTokens.size ? overlap.length / queryTokens.size : 0
      const g = gate.perAsset[asset.id] || {}
      return { assetId: asset.id, kind: asset.kind, title: asset.title, score: Number(score.toFixed(3)), matchedTerms: overlap.slice(0, 12), matchedTags: tagOverlap, license: asset.license || null, uri: asset.uri || null, contentDigest: asset.contentDigest || null, assetClass: g.assetClass || 'unclassified', gateOutcome: g.outcome || 'blocked', plateDigest: g.plateDigest || null, contentBinding: g.contentBinding || null, selectable: g.selectable === true, gateReasons: g.reasons || [] }
    }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.assetId.localeCompare(b.assetId))
    // Blocked candidates never enter the selectable collection and are
    // never a fallback; excludedCandidates is audit/explainability only.
    const ranked = scored.filter(item => item.selectable).slice(0, 5)
    const excludedCandidates = scored.filter(item => !item.selectable).slice(0, 5)
      .map(item => ({ ...item, selectable: false, nonSelectableReason: 'anchor-gate-excluded' }))
    return { shotId: shot.id, title: shot.title, queryTerms: [...queryTokens].slice(0, 24), candidates: ranked, excludedCandidates, status: ranked.length ? 'candidates-require-human-selection' : excludedCandidates.length ? 'all-matches-blocked-by-anchor-gate' : 'no-evidence-match', autoBound: false }
  })
  return { schemaVersion: 1, source: 'caller-supplied-asset-metadata-only', assetCount: catalog.length, shotCount: matches.length, matches, automaticAssetSelection: false, gateMode: gate.gateMode, anchorCoverage: gate.anchorCoverage, assetYield: gate.assetYield, note: '候选只基于素材元数据词项重合；不代表模型看过素材内容、授权已获批准或镜头语义已匹配。blocked 候选只进 excludedCandidates（不可选、无回退）。' }
}

export function buildDirectorProductionPacket(plan, assets = [], options = {}) {
  const matching = matchDirectorShotsToAssets(plan, assets, options)
  const unresolved = matching.matches.filter(item => item.candidates.length === 0).map(item => item.shotId)
  const pendingSelection = matching.matches.filter(item => item.candidates.length > 0).map(item => item.shotId)
  const anchorBlockedShots = matching.matches.filter(item => item.excludedCandidates.length > 0).map(item => item.shotId)
  const visualDiversity = auditDirectorVisualDiversity(plan.shots)
  const packet = {
    schemaVersion: 2, planTitle: plan.title, rendererContract: plan.rendererContract,
    gateMode: matching.gateMode, anchorCoverage: matching.anchorCoverage, assetYield: matching.assetYield,
    shotCards: plan.shots.map(shot => ({ ...shot, assetCandidates: matching.matches.find(row => row.shotId === shot.id)?.candidates || [], excludedCandidates: matching.matches.find(row => row.shotId === shot.id)?.excludedCandidates || [], assetBinding: null, status: 'awaiting-asset-selection' })),
    visualDiversity,
    renderDirectives: { consumePerShotVisualGrammar: true, enforceVisualChangePlan: true, rejectUnreviewedRepeatedBackground: true, note: '这些是制作约束；当前包不声称已对渲染像素执行视觉检查。' },
    audioPlan: plan.audioPlan, vocalPlan: options?.vocalPlan || { mode: 'none', hasVocals: false, label: '无人声器乐版', declarationComplete: true }, musicSections: plan.musicSections, workSegments: plan.workSegments,
    gates: plan.productionGates?.gates || [],
    readiness: { totalShots: plan.shots.length, candidatesAvailable: pendingSelection.length, noMetadataMatch: unresolved.length, anchorBlockedShots: anchorBlockedShots.length, blockedAnchors: matching.anchorCoverage.blockedAnchors, authorizedAnchors: matching.anchorCoverage.authorizedAnchors, gateMode: matching.gateMode, visualDiversityVerdict: visualDiversity.verdict, readyForTimelineAssembly: false, reason: visualDiversity.verdict === 'fail' ? 'visual-diversity-gate-failed' : matching.gateMode !== 'gate' ? 'legacy-uncovered-no-anchor-gate-evidence' : 'all-shot-assets-require-explicit-selection-and-license-review' },
    nextActions: [...(visualDiversity.issues.length ? ['先修复视觉多样性门禁：' + visualDiversity.issues.map(item => item.code).join(', ')] : []), ...(anchorBlockedShots.length ? ['anchor 门禁已排除 ' + matching.anchorCoverage.blockedAnchors + ' 个候选（excludedCandidates 不可选、无回退）；补静帧审查/同意证据后重建生产卡'] : []), ...(unresolved.length ? ['为无元数据匹配的镜头补充素材或人工指定素材'] : []), ...(pendingSelection.length ? ['人工选择每个镜头素材并核对授权、时长和入出点'] : []), '制作首镜样片并绑定渲染版本，等待用户明确批准后再量产'],
    claims: { assetsViewed: false, licenseApproved: false, timelineAssembled: false, renderExecuted: false, anchorGateEnforced: matching.gateMode === 'gate', packetEligibilityIsPerpetualAuthorization: false },
  }
  // Round 23: packet identity binds authorized candidate references
  // incl. verified content identity; any mutation changes the digest.
  packet.packetDigest = computePacketDigest(packet)
  return packet
}


export function buildStory4ActBlueprint({
  topic = 'DSH 3.0 剧情向宣传片',
  durationSec = 120,
  bpm = 128,
  cast = ['GPT', 'Gemini', 'GLM', 'DeepSeek', 'Claude', 'Qwen', 'Grok'],
  cutoutMode = 'anime-grabcut',
} = {}) {
  const dur = Math.max(24, Math.min(300, Number(durationSec) || 120))
  const safeBpm = Math.max(60, Math.min(220, Number(bpm) || 128))
  const actWeights = [0.23, 0.25, 0.32, 0.20]
  const acts = [
    {
      actId: 'act-1-chat-conflict',
      title: '第一幕：群聊吐槽与冲突引入',
      startSec: 0,
      durationSec: Number((dur * actWeights[0]).toFixed(2)),
      masterTemplate: 'ChatDramaStage',
      storyboardShots: ['macro-prompt', 'ai-thinking-pulse', 'stream-reply-pullback', 'verdict-callout'],
      aiThinkingAnimation: true,
      expressionMode: 'staggered-3d',
      bgmMood: 'comedy-bounce',
      cutoutMode,
      purpose: '通过拟真聊天气泡与角色弹跳立绘抛出现实痛点，末尾触发 3D 传送门撕裂转场',
    },
    {
      actId: 'act-2-hypercut-awakening',
      title: '第二幕：2D 平面快切与全风格觉醒',
      startSec: Number((dur * actWeights[0]).toFixed(2)),
      durationSec: Number((dur * actWeights[1]).toFixed(2)),
      masterTemplate: 'Hypercut2DStage',
      expressionMode: '2d-hypercut',
      bgmMood: 'hype-edm',
      cutoutMode,
      purpose: '以 0.25s–0.35s 高频硬切与 6 种转场串烧多画风，配实时角色玩梗弹幕',
    },
    {
      actId: 'act-3-3d-staggered-climax',
      title: '第三幕：真 3D 循序进场与 Z 轴穿插高潮',
      startSec: Number((dur * (actWeights[0] + actWeights[1])).toFixed(2)),
      durationSec: Number((dur * actWeights[2]).toFixed(2)),
      masterTemplate: 'Staggered3DStage',
      expressionMode: '3d-staggered',
      bgmMood: 'dramatic-cyber',
      cutoutMode,
      purpose: '将纯净 RGBA 抠像角色置入前后 Z 轴轨道遮挡、3D 多面体与传送门电弧',
    },
    {
      actId: 'act-4-bento-finale',
      title: '第四幕：Bento 控制台落版与首尾呼应',
      startSec: Number((dur * (actWeights[0] + actWeights[1] + actWeights[2])).toFixed(2)),
      durationSec: Number((dur * actWeights[3]).toFixed(2)),
      masterTemplate: 'EditorialCardStage',
      expressionMode: 'staggered-3d',
      bgmMood: 'hype-edm',
      cutoutMode,
      purpose: '汇总核心数据对比并由全员立绘弹跳谢幕，完成与第一幕对话的首尾呼应',
    },
  ]
  return { ok: true, topic, durationSec: dur, bpm: safeBpm, cast: Array.isArray(cast) ? cast : [], acts }
}
