#!/usr/bin/env node
/**
 * analyze-reference.mjs — 参考片风格测绘（改自 code-video-showcase 的 analyze-reference.sh 思路，MIT）
 *
 * 用法：node tools/analyze-reference.mjs <video> [--json out.json] [--threshold 0.30] [--samples 3]
 * 输出：时长/分辨率/帧率/码率、场景切点与切点间隔分布、每秒亮度与运动量曲线摘要、
 *      主色占比（4×4×4 调色板前 6）、字幕区亮度（底部 14% 平均）、AE（自动曝光）提示。
 * 用途：把「参考片看起来舒服」变成可复制的数字，再喂给分镜/主题/后处理参数。
 */
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'

const argv = process.argv.slice(2)
const file = argv.find(a => !a.startsWith('--'))
if (!file) { console.error('usage: analyze-reference.mjs <video> [--json out.json]'); process.exit(2) }
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d }
const thr = Number(opt('threshold', 0.3))
const outJson = opt('json', '')

const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries',
  'format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate', '-of', 'json', file], { encoding: 'utf8' }))
const v = (probe.streams || [])[0] || {}
const dur = Number(probe.format?.duration || 0)
const [num, den] = String(v.r_frame_rate || '0/1').split('/').map(Number)
const fps = den ? num / den : 0

// 场景切点（showinfo 走 stderr，必须用 spawnSync 读 stderr，execFileSync 成功时拿不到）
let cuts = []
{
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file,
    '-vf', `select='gt(scene,${thr})',showinfo`, '-an', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 })
  const text = String(r.stderr || '') + String(r.stdout || '')
  cuts = text.split('\n').filter(l => l.includes('pts_time:')).map(l => Number(String(l).split('pts_time:')[1].split(' ')[0])).filter(Number.isFinite)
}
cuts.sort((a, b) => a - b)
const gaps = cuts.slice(1).map((t, i) => +(t - cuts[i]).toFixed(3))

// 每秒采样：亮度 / 运动量 / 主色 / 底部字幕区亮度
const W = 160, H = 90
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `fps=1,scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 29 })
const FS = W * H * 3
const n = Math.floor(raw.length / FS)
const luma = [], motion = [], subLuma = []
const pal = new Map()
for (let i = 0; i < n; i++) {
  const b = raw.subarray(i * FS, (i + 1) * FS)
  let s = 0, sub = 0
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 3
    const L = b[p] * 0.299 + b[p + 1] * 0.587 + b[p + 2] * 0.114
    s += L
    if (y >= Math.floor(H * 0.86)) sub += L
  }
  luma.push(+(s / (W * H)).toFixed(2))
  subLuma.push(+(sub / (W * H * 0.14)).toFixed(2))
  if (i > 0) {
    const prev = raw.subarray((i - 1) * FS, i * FS)
    let d = 0
    for (let p = 0; p < FS; p++) d += Math.abs(b[p] - prev[p])
    motion.push(+(d / FS).toFixed(2))
  }
  for (let p = 0; p < FS; p += 3) {
    const k = (b[p] >> 5) * 64 + (b[p + 1] >> 5) * 8 + (b[p + 2] >> 5)
    pal.set(k, (pal.get(k) || 0) + 1)
  }
}
const total = n * W * H
const palette = [...pal.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, c]) => ({
  hex: '#' + [((k >> 6) & 7) * 32 + 16, ((k >> 3) & 7) * 32 + 16, (k & 7) * 32 + 16].map(x => x.toString(16).padStart(2, '0')).join(''),
  pct: +(c / total * 100).toFixed(1),
}))
const avg = (a) => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : 0

const report = {
  file, duration: +dur.toFixed(3), sizeMB: +(Number(probe.format?.size || 0) / 1048576).toFixed(2),
  width: v.width, height: v.height, fps: +fps.toFixed(3), codec: v.codec_name,
  sceneCuts: { threshold: thr, count: cuts.length, times: cuts.slice(0, 40), avgGap: gaps.length ? +(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(2) : null, minGap: gaps.length ? Math.min(...gaps) : null, maxGap: gaps.length ? Math.max(...gaps) : null },
  perSecond: { samples: n, lumaAvg: avg(luma), lumaMin: luma.length ? Math.min(...luma) : 0, lumaMax: luma.length ? Math.max(...luma) : 0, motionAvg: avg(motion), subtitleBandLumaAvg: avg(subLuma) },
  palette,
  hints: [],
}
if (report.sceneCuts.count === 0) report.hints.push('无硬切：全片靠连续动效衔接，转场应按"同场景硬切/叠化"以外的手段设计')
if (report.perSecond.subtitleBandLumaAvg > 90) report.hints.push('底部字幕区偏亮：白字会糊，需要加暗色承载层或降低背景亮度')
if (report.perSecond.lumaAvg < 25) report.hints.push('整体偏暗：注意暗部层次，后处理 bloom 阈值要压低')
if (report.perSecond.motionAvg < 8) report.hints.push('运动量偏低：镜头或图形需要更明确的位移/生长')

const text = JSON.stringify(report, null, 2)
console.log(text)
if (outJson) { fs.writeFileSync(outJson, text + '\n', 'utf8'); console.error('saved:', outJson) }
