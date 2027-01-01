#!/usr/bin/env node
/**
 * tools/vision-fill.mjs — 用读图模型补齐风格卡里「算不出来」的维度
 *
 * 用法：
 *   node tools/vision-fill.mjs <video> [--out card.json] [--frames 3] [--no-proxy]
 *
 * 流程：抽 3 帧（首/中/末）→ 读图模型给结论 → 合并进 analyzeVideo 产出的风格卡。
 * 判不出的维度保持 null 并列出，绝不塞默认值。
 */

import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { analyzeVideo, probeVideo, extractFrames } from '../src/analyze.js'
import { describeFrames, fillVisualDims } from '../src/vision.js'

const argv = process.argv.slice(2)
const video = argv.find((a) => !a.startsWith('--'))
if (!video) {
  console.error('用法: node tools/vision-fill.mjs <video> [--out card.json] [--frames 3] [--no-proxy]')
  process.exit(64)
}
const argOf = (name, fallback) => {
  const i = argv.indexOf('--' + name)
  return i === -1 ? fallback : argv[i + 1]
}
const outPath = argOf('out', null)
const frameCount = Number(argOf('frames', '3'))
const noProxy = argv.includes('--no-proxy')

const t0 = Date.now()
const meta = await probeVideo(video)
if (!meta.ok) {
  console.error('探测失败:', meta.error || meta)
  process.exit(1)
}

// 首 / 中 / 末：按时长三等分取点，避开首尾黑场
const stops = []
for (let i = 0; i < frameCount; i += 1) {
  const ratio = frameCount === 1 ? 0.5 : 0.08 + (0.84 * i) / (frameCount - 1)
  stops.push({ sec: Math.round(meta.durationSec * ratio * 1000) / 1000, role: 'vision' })
}
const frameDir = mkdtempSync(join(tmpdir(), 'atomstudy-vision-'))
const extracted = await extractFrames(video, { outDir: frameDir, timestamps: stops, width: 960 })
if (!extracted.frames || extracted.frames.length === 0) {
  console.error('抽帧失败:', extracted)
  process.exit(1)
}
console.log(`抽帧: ${extracted.frames.length} 张 → ${frameDir}`)

const base = await analyzeVideo(video, { allowWrite: false })
if (!base || base.ok !== true) {
  console.error('分析失败:', base)
  process.exit(1)
}
console.log(`基础卡: cutsPerMin=${base.styleCard.pace.cutsPerMin} motionMean=${base.styleCard.motion.motionMean} todo=${base.todo.length} 项`)

const described = await describeFrames({
  frames: extracted.frames.map((f) => f.file),
  settings: noProxy ? { proxy: null } : {},
})
if (!described.ok) {
  console.error('读图失败:', described.code, '-', described.error)
  if (described.hint) console.error('提示:', described.hint)
  process.exit(2)
}
console.log(`读图: ${described.via.model} via ${described.via.proxy || '直连'} (key ${described.via.keyFrom})`)
if (!described.parsed) {
  console.error('模型返回里没有可用 JSON，原文前 200 字：', String(described.raw).slice(0, 200))
  process.exit(3)
}

const merged = fillVisualDims(base.styleCard, described.parsed)
const card = merged.card
card.visual = { ...(card.visual || {}), analyzedAt: new Date().toISOString() }

console.log('\n—— 已补齐 ——')
for (const k of merged.filled) console.log('  ✓ ' + k)
console.log('—— 仍为 null ——')
for (const k of merged.stillNull) console.log('  · ' + k)

console.log('\n—— 视觉结论 ——')
console.log(JSON.stringify({
  zoom: card.visual.zoom ?? null,
  pan: card.visual.pan ?? null,
  shake: card.visual.shake ?? null,
  textSamples: card.visual.textSamples ?? [],
  paletteNote: card.visual.paletteNote ?? null,
  postfx: card.postfx,
  typography: card.typography,
}, null, 2))

if (outPath) {
  mkdirSync(join(outPath, '..'), { recursive: true })
  writeFileSync(outPath, JSON.stringify(card, null, 2))
  console.log(`\n已写入 ${outPath}（${(JSON.stringify(card).length / 1024).toFixed(1)} KB）`)
}
console.log(`用时 ${((Date.now() - t0) / 1000).toFixed(1)}s`)
