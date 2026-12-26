/**
 * dsh-svg-motion/styles.js — 风格预设库与节奏预设库
 *
 * 数据在 `presets/styles.json`（20 套风格卡）与 `presets/rhythm.json`（4 套节奏卡）。
 * 本模块只做纯函数解析：列表、按 id 取卡、按关键词匹配、把「风格 × 节奏」拼成
 * 可直接塞进简报/分镜/提示词的注入块。不发请求、不落盘、不读密钥。
 *
 * 边界：风格卡是**起手参数**（技能 §1.2「设计先于编码」），不是审美结论；
 * 取用后仍要按技能 §12 的 14 维自检，允许在卡的基础上改动但必须写明改了哪一维。
 *
 * @module dsh-svg-motion/styles
 */

import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const STYLES_URL = join(HERE, 'presets', 'styles.json')
const RHYTHM_URL = join(HERE, 'presets', 'rhythm.json')

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))

const STYLE_DOC = readJson(STYLES_URL)
const RHYTHM_DOC = readJson(RHYTHM_URL)

/** 全部风格卡（按 no 排序，00 在最前）。 */
export const STYLES = Object.freeze(
  [...STYLE_DOC.styles].sort((a, b) => String(a.no).localeCompare(String(b.no))),
)

/** 全部节奏卡。 */
export const RHYTHMS = Object.freeze([...RHYTHM_DOC.presets])

const STYLE_BY_ID = new Map(STYLES.map((s) => [s.id, s]))
const RHYTHM_BY_ID = new Map(RHYTHMS.map((r) => [r.id, r]))

export const STYLE_INDEX_SHA = createHash('sha256').update(JSON.stringify(STYLE_DOC)).digest('hex').slice(0, 16)

export const DEFAULT_STYLE_ID = 'editorial-natural'
export const DEFAULT_RHYTHM_ID = 'beat-120'

/** 归一化：小写、去空白与常见标点，便于中文关键词匹配。 */
const norm = (text) => String(text == null ? '' : text).toLowerCase().replace(/[\s·、，,。./\\|()（）\[\]【】"'"'：:；;-]+/g, '')

/**
 * 仅供设置页使用的缩略目录。保留足够的视觉参数用于本地 SVG 缩略图，
 * 不返回提示词长文、来源路径或任何用户/凭据数据。
 */
const PREVIEW_KIND = Object.freeze({
  'editorial-natural': 'editorial', 'flat-science': 'science', 'math-motion': 'math',
  'keynote-min': 'keynote', whiteboard: 'whiteboard', 'cyber-glitch': 'glitch',
  'ink-landscape': 'ink', 'data-viz': 'chart', 'pixel-8bit': 'pixel',
  'code-screen': 'code', 'clay-3d': 'clay', 'vertical-short': 'vertical',
  'pop-comic': 'comic', memphis: 'memphis', 'swiss-poster': 'swiss',
  'neon-brick': 'neon', 'film-doc': 'film', blueprint: 'blueprint',
  'radial-spectrum': 'radial', 'glass-gradient': 'glass',
})

export function compactStyles() {
  return STYLES.map((s) => ({
    id: s.id,
    no: s.no,
    name: s.name,
    en: s.en,
    useFor: s.useFor,
    palette: { ...s.palette },
    typography: { heading: s.type.heading, body: s.type.body, mono: s.type.mono, headingPx: s.type.headingPx, keywordPx: s.type.keywordPx, weight: s.type.weight, tracking: s.type.tracking },
    layout: { density: s.layout.density, focus: s.layout.focus, safeArea: s.layout.safeArea },
    motion: { in: s.motion.in, enter: s.motion.enter, camera: s.motion.camera, motifs: [...s.motion.motifs] },
    post: { bloom: s.post.bloom, grain: s.post.grain, vignette: s.post.vignette, chroma: s.post.chroma },
    transitions: [...s.transitions],
    previewKind: PREVIEW_KIND[s.id] || 'editorial',
    aliases: [...(s.aliases || [])],
  }))
}

export function compactRhythms() {
  return RHYTHMS.map((r) => ({ id: r.id, name: r.name, bpm: r.bpm, beatSec: r.beatSec, useFor: r.useFor, aliases: r.aliases }))
}

/** 整库目录（列表工具用）：一行一套，够模型挑，不撑上下文。 */
export function listStyles() {
  return STYLES.map((s) => `${s.no} ${s.name}（${s.id}）— ${s.useFor}`)
}

export function getStyle(id) {
  if (typeof id !== 'string' || id.length === 0) return undefined
  return STYLE_BY_ID.get(id) ?? STYLE_BY_ID.get(id.trim())
}

export function getRhythm(id) {
  if (typeof id !== 'string' || id.length === 0) return undefined
  return RHYTHM_BY_ID.get(id) ?? RHYTHM_BY_ID.get(id.trim())
}

/**
 * 按关键词/一句话描述匹配风格，返回按分数排序的候选。
 * 评分：id 精确 6；name 含 4；alias 含 3；useFor 含 1。无命中返回空数组（调用方回退默认风格）。
 */
export function matchStyles(query, limit = 5) {
  const q = norm(query)
  if (q.length === 0) return []
  const scored = []
  for (const s of STYLES) {
    let score = 0
    const hits = []
    if (norm(s.id) === q) score += 6
    if (norm(s.name).includes(q) || q.includes(norm(s.name))) { score += 4; hits.push(s.name) }
    for (const a of s.aliases || []) {
      const na = norm(a)
      if (na.length >= 2 && (q.includes(na) || na.includes(q))) { score += 3; hits.push(a); break }
    }
    if (norm(s.en).includes(q)) { score += 3; hits.push(s.en) }
    if (norm(s.useFor).includes(q)) score += 1
    if (score > 0) scored.push({ id: s.id, no: s.no, name: s.name, score, matched: [...new Set(hits)], useFor: s.useFor })
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, Math.max(1, limit))
}

/** 把色板摊成「一色一职能」，并给出占比约束（技能 §1.4 / v9 审美律）。 */
export function paletteRoles(style) {
  const p = style.palette
  return {
    bg: p.bg,
    surface: p.surface,
    ink: p.ink,
    muted: p.muted,
    accent: p.accent,
    accent2: p.accent2,
    accent3: p.accent3,
    ratio: '70/20/10 — 主色占结构，辅助色承接信息，强调色只给动作与峰值，面积 ≤3%',
    oneColorOneJob: '同屏不得让两个高饱和色大面积发光；层级靠字重/尺度/透明度而非加色',
  }
}

/** 一套风格的实现清单：把卡里的参数翻成「写代码时要落哪些东西」。 */
export function styleChecklist(style) {
  const s = style
  return [
    `画布安全区：${s.layout.safeArea}；密度 ${s.layout.density}；焦点 ${s.layout.focus}`,
    `字体：标题 ${s.type.heading} ${s.type.headingPx}px / 正文 ${s.type.body} / 等宽 ${s.type.mono}；字重 ${s.type.weight}，字距 ${s.type.tracking}`,
    `动效语言：入场「${s.motion.in}」；进入节奏「${s.motion.enter}」；镜头「${s.motion.camera}」`,
    `母题：${s.motion.motifs.join(' / ')}`,
    `后处理起手：bloom ${s.post.bloom} / 颗粒 ${s.post.grain} / 暗角 ${s.post.vignette} / 色差 ${s.post.chroma}px（至少两项肉眼可辨）`,
    `转场优先：${s.transitions.join(' / ')}（实现见 svg_motion_transition；禁止未声明的孤帧闪黑）`,
    `配器：${s.audio.instruments.join(' + ')}，${s.audio.bpm} BPM，和弦 ${s.audio.chords.join(' / ')}`,
    `SVG 实现要点：${s.plan.join('；')}`,
    `生图尾巴：${s.promptTail}`,
    `禁忌：${s.forbid.join('；')}`,
  ]
}

/**
 * 组装注入块：风格 × 节奏，可直接贴进分镜表或任务对象。
 * 返回 markdown 文本 + 结构化 palette，模型两者都能用。
 */
export function styleBlock(styleId, rhythmId) {
  const style = getStyle(styleId) || getStyle(DEFAULT_STYLE_ID)
  const rhythm = getRhythm(rhythmId) || getRhythm(DEFAULT_RHYTHM_ID)
  const lines = []
  lines.push(`## 风格预设 · ${style.no} ${style.name}（${style.id}）`)
  lines.push(`- 适用：${style.useFor}`)
  lines.push(`- 色板：bg ${style.palette.bg} / surface ${style.palette.surface} / ink ${style.palette.ink} / muted ${style.palette.muted} / accent ${style.palette.accent} / accent2 ${style.palette.accent2} / accent3 ${style.palette.accent3}`)
  lines.push(`- 色彩纪律：${paletteRoles(style).ratio}；${paletteRoles(style).oneColorOneJob}`)
  lines.push(`- 字体：${style.type.heading} ${style.type.headingPx}px（标题）· ${style.type.body}（正文）· ${style.type.mono}（等宽）`)
  lines.push(`- 构图：${style.layout.focus}；密度 ${style.layout.density}；安全区 ${style.layout.safeArea}`)
  lines.push(`- 动效：${style.motion.in}；进入 ${style.motion.enter}；镜头 ${style.motion.camera}`)
  lines.push(`- 母题：${style.motion.motifs.join(' / ')}`)
  lines.push(`- 后处理：bloom ${style.post.bloom} · 颗粒 ${style.post.grain} · 暗角 ${style.post.vignette} · 色差 ${style.post.chroma}px`)
  lines.push(`- 转场：${style.transitions.join(' / ')}`)
  lines.push(`- 配器：${style.audio.instruments.join(' + ')} @ ${style.audio.bpm} BPM`)
  if (rhythm && rhythm.id !== 'none') {
    lines.push(`## 节奏 · ${rhythm.name}（${rhythm.id}）`)
    lines.push(`- 拍长 ${rhythm.beatSec}s；卡点冲击：白闪 ${rhythm.hit.flash.from}→0 / ${rhythm.hit.flash.durSec}s，缩放 ${rhythm.hit.scale.from}→1 / ${rhythm.hit.scale.durSec}s（${rhythm.hit.scale.ease}），抖动 ${rhythm.hit.shake.px}px / ${rhythm.hit.shake.durSec}s`)
    lines.push(`- 推镜：${rhythm.pushIn.from}→${rhythm.pushIn.to}（${rhythm.pushIn.durSec}），单向无回拉`)
    if (rhythm.heavyCard) lines.push(`- 大字卡：第 1 拍 ${rhythm.heavyCard.beat1.line1Px}px，第 2 拍关键词 ${rhythm.heavyCard.beat2.keywordPx}px；砸入 scale ${rhythm.heavyCard.beat1.scale.join('→')} + blur ${rhythm.heavyCard.beat1.blur.join('→')}，${rhythm.heavyCard.beat1.enterSec}s ${rhythm.heavyCard.beat1.ease}`)
    if (rhythm.flashCut) lines.push(`- 快闪：${rhythm.flashCut.count} 张 × ${rhythm.flashCut.eachSec}s，每切缩放 ${rhythm.flashCut.scale.join('→')}`)
    if (rhythm.label) lines.push(`- 标签：${rhythm.label.shape} 贴${rhythm.label.position}，${rhythm.label.text}${rhythm.label.subtitleBottom ? '；保留底部字幕条' : '；不设底部字幕'}`)
  } else if (rhythm) {
    lines.push(`## 节奏 · ${rhythm.name}：不设卡点与震屏，机位稳定、可读性优先`)
  }
  lines.push('## 实现要点')
  for (const item of style.plan) lines.push(`- ${item}`)
  lines.push('## 禁忌')
  lines.push(`- ${style.forbid.join('；')}`)
  lines.push('## 边界')
  lines.push('- 以上是起手参数；改动任何一维都要说明改了什么、为什么（技能 §1.2 设计先于编码）。')
  return { text: lines.join('\n'), style, rhythm, palette: paletteRoles(style) }
}

/** 给简报工具的「风格段」用：只取色板 + 字体 + 动效关键词。 */
export function briefStyleSlice(styleId, rhythmId) {
  const style = getStyle(styleId) || getStyle(DEFAULT_STYLE_ID)
  const rhythm = getRhythm(rhythmId) || getRhythm(DEFAULT_RHYTHM_ID)
  return {
    id: style.id,
    no: style.no,
    name: style.name,
    palette: paletteRoles(style),
    typography: style.type,
    layout: style.layout,
    motion: style.motion,
    post: style.post,
    transitions: style.transitions,
    audio: style.audio,
    promptTail: style.promptTail,
    forbid: style.forbid,
    rhythm: rhythm ? { id: rhythm.id, name: rhythm.name, bpm: rhythm.bpm, beatSec: rhythm.beatSec } : null,
  }
}
