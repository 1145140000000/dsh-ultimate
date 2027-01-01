#!/usr/bin/env node
/**
 * 由 presets/styles.json + presets/rhythm.json 生成 knowledge/styles.md（单一事实来源）。
 * 用法：node tools/gen-styles-md.mjs [--check]
 *   --check 只比对不写盘；发现知识库与预设不一致时退出码 1。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const styles = JSON.parse(readFileSync(join(ROOT, 'presets/styles.json'), 'utf8'))
const rhythm = JSON.parse(readFileSync(join(ROOT, 'presets/rhythm.json'), 'utf8'))

const lines = []
lines.push('# 风格预设库 · 20 套风格 × 4 套节奏')
lines.push('')
lines.push(`源：${styles.source}。由 \`tools/gen-styles-md.mjs\` 从 \`presets/*.json\` 生成，改预设请改 JSON 再重跑，不要手改本文件。`)
lines.push('')
lines.push('用法：`svg_motion_style action=apply id=<风格> rhythmId=<节奏>` 取注入块 → `svg_motion_brief` 出七项简报 → `svg_motion_storyboard` 排分镜。参数是起手值，改动要写清改了哪一维。')
lines.push('')
lines.push('## 一、风格索引')
lines.push('')
lines.push('| 编号 | id | 风格 | 适合 | 强调色 |')
lines.push('|---|---|---|---|---|')
for (const s of styles.styles) {
  lines.push(`| ${s.no} | \`${s.id}\` | ${s.name} | ${s.useFor} | \`${s.palette.accent}\` |`)
}
lines.push('')
lines.push('## 二、风格卡明细')
for (const s of styles.styles) {
  lines.push('')
  lines.push(`### ${s.no} ${s.name}（\`${s.id}\`）`)
  lines.push('')
  lines.push(`- 英文：${s.en}`)
  lines.push(`- 关键词：${s.aliases.join('、')}`)
  lines.push(`- 适用：${s.useFor}`)
  lines.push(`- 色板：bg \`${s.palette.bg}\` · surface \`${s.palette.surface}\` · ink \`${s.palette.ink}\` · muted \`${s.palette.muted}\` · accent \`${s.palette.accent}\` · accent2 \`${s.palette.accent2}\` · accent3 \`${s.palette.accent3}\``)
  lines.push(`- 字体：${s.type.heading} ${s.type.headingPx}px / ${s.type.body} / ${s.type.mono}，字重 ${s.type.weight}，字距 ${s.type.tracking}`)
  lines.push(`- 构图：${s.layout.focus}；密度 ${s.layout.density}；安全区 ${s.layout.safeArea}`)
  lines.push(`- 动效：${s.motion.in}；进入 ${s.motion.enter}；镜头 ${s.motion.camera}`)
  lines.push(`- 母题：${s.motion.motifs.join(' / ')}`)
  lines.push(`- 后处理：bloom ${s.post.bloom} · 颗粒 ${s.post.grain} · 暗角 ${s.post.vignette} · 色差 ${s.post.chroma}px`)
  lines.push(`- 转场：${s.transitions.join(' / ')}`)
  lines.push(`- 配器：${s.audio.instruments.join(' + ')} @ ${s.audio.bpm} BPM，和弦 ${s.audio.chords.join(' / ')}`)
  lines.push(`- SVG 实现要点：`)
  for (const item of s.plan) lines.push(`  - ${item}`)
  lines.push(`- 生图尾巴：${s.promptTail}`)
  lines.push(`- 禁忌：${s.forbid.join('；')}`)
}
lines.push('')
lines.push('## 三、节奏预设')
for (const r of rhythm.presets) {
  lines.push('')
  lines.push(`### ${r.name}（\`${r.id}\`）`)
  lines.push('')
  lines.push(`- 拍长：${r.beatSec === null ? '无固定拍' : r.beatSec + 's'}（${r.bpm === null ? '无 BPM' : r.bpm + ' BPM'}）`)
  lines.push(`- 适用：${r.useFor}`)
  if (r.hit) {
    lines.push(`- 卡点冲击：白闪 ${r.hit.flash.from}→0 / ${r.hit.flash.durSec}s；缩放 ${r.hit.scale.from}→1 / ${r.hit.scale.durSec}s（${r.hit.scale.ease}）；抖动 ${r.hit.shake.px}px / ${r.hit.shake.durSec}s`)
  } else {
    lines.push('- 卡点冲击：不设（禁止为了「有节奏」而抖动）')
  }
  lines.push(`- 推镜：${r.pushIn.from}→${r.pushIn.to}（${r.pushIn.durSec}），单向无回拉`)
  if (r.heavyCard) {
    lines.push(`- 大字卡：第 1 拍 ${r.heavyCard.beat1.line1Px}px，第 2 拍关键词 ${r.heavyCard.beat2.keywordPx}px；砸入 scale ${r.heavyCard.beat1.scale.join('→')} + blur ${r.heavyCard.beat1.blur.join('→')}，${r.heavyCard.beat1.enterSec}s ${r.heavyCard.beat1.ease}；抖 ${r.heavyCard.shakePx.join('/')}px`)
    lines.push(`- 回声大字：${r.heavyCard.echo}`)
  }
  if (r.flashCut) lines.push(`- 快闪：${r.flashCut.count} 张 × ${r.flashCut.eachSec}s，每切缩放 ${r.flashCut.scale.join('→')}${r.flashCut.whiteFlash ? '，带白闪' : ''}`)
  if (r.dropOut) lines.push(`- Drop-out：卡片期间音乐压到 ${Math.round(r.dropOut.musicGain * 100)}%`)
  lines.push(`- 标签：${r.label.shape} 贴${r.label.position}，${r.label.text}${r.label.subtitleBottom ? '；保留底部字幕条' : '；不设底部字幕'}`)
  lines.push(`- 结构：${r.structure.map((x) => `${x.name} ${x.sec}s`).join(' → ')}`)
}
lines.push('')
lines.push('## 四、通用纪律（与技能正文一致）')
lines.push('')
lines.push('- 一色一职能：主色承担结构，强调色只给动作与峰值，面积 ≤3%。')
lines.push('- 后处理必须肉眼可辨：bloom / 颗粒 / 暗角 / 色差至少两项在 100% 比例下看得出来。')
lines.push('- 镜头运动必须有对象；推到位就停，禁止无意义向中心放大。')
lines.push('- 几何内容必须有坐标系、刻度、标注；半径/切线这类量要动画化（生长、扫掠、计数）。')
lines.push('- 转场默认 match / push / wipe / dissolve，flash 只给重拍；转场窗口双画，禁止孤帧闪黑。')
lines.push('')

const text = lines.join('\n')
const target = join(ROOT, 'knowledge/styles.md')
if (process.argv.includes('--check')) {
  const before = readFileSync(target, 'utf8')
  if (before !== text) {
    console.error('knowledge/styles.md 与 presets/*.json 不一致 —— 重跑 node tools/gen-styles-md.mjs')
    process.exit(1)
  }
  console.log('knowledge/styles.md 与预设一致')
} else {
  writeFileSync(target, text)
  console.log(`wrote knowledge/styles.md (${text.length} chars, ${styles.styles.length} styles, ${rhythm.presets.length} rhythms)`)
}
