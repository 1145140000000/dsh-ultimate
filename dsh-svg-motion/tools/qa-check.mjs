#!/usr/bin/env node
/**
 * qa-check.mjs — 成片交付门（改自 code-video-showcase 的 qa-check.sh 思路，MIT）
 *
 * 用法：
 *   node tools/qa-check.mjs <video.mp4> [--expect-w 1920 --expect-h 1080 --expect-fps 30 --expect-dur 108.4] [--strict]
 *   node tools/qa-check.mjs <dir>        # 目录内所有 mp4 逐个检查（分段渲染收口用）
 *
 * 检查项：编码/像素格式/分辨率/帧率/帧数/时长/声道；
 * 抽样帧：亮度均值（防全黑）、相邻采样帧差异（防静止）、三帧互异（防停帧）。
 * 退出码：0 全过；1 有 FAIL；2 参数错误。
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const target = args.find(a => !a.startsWith('--'))
if (!target) { console.error('usage: qa-check.mjs <file-or-dir> [--expect-* ...] [--strict]'); process.exit(2) }
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 && args[i + 1] ? Number(args[i + 1]) : d }
const strict = args.includes('--strict')
const EXP = { w: opt('expect-w', 0), h: opt('expect-h', 0), fps: opt('expect-fps', 0), dur: opt('expect-dur', 0) }

const probe = (f) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries',
  'stream=codec_name,pix_fmt,width,height,r_frame_rate,nb_read_frames,sample_rate,channels:format=duration,size',
  '-of', 'json', f], { encoding: 'utf8' }))

function frameStats(f) {
  // 每秒抽 1 帧，缩到 96x54 取 RGB；用「逐帧像素签名」判互异，用「相邻帧像素差」判运动
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', 'fps=1,scale=96:54', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 })
  const FS = 96 * 54 * 3
  const n = Math.floor(raw.length / FS)
  const luma = [], sigs = []
  let motion = 0
  for (let i = 0; i < n; i++) {
    const buf = raw.subarray(i * FS, (i + 1) * FS)
    let sum = 0
    for (let p = 0; p < FS; p += 3) sum += buf[p] * 0.299 + buf[p + 1] * 0.587 + buf[p + 2] * 0.114
    luma.push(sum / (96 * 54))
    sigs.push(createHash('md5').update(buf).digest('hex'))
    if (i > 0) {
      const prev = raw.subarray((i - 1) * FS, i * FS)
      let d = 0
      for (let p = 0; p < FS; p++) d += Math.abs(buf[p] - prev[p])
      motion += d / FS
    }
  }
  const distinct = new Set(sigs).size
  return {
    n,
    lumaAvg: n ? luma.reduce((a, b) => a + b, 0) / n : 0,
    lumaMax: n ? Math.max(...luma) : 0,
    motionAvg: n > 1 ? motion / (n - 1) : 0,
    distinct,
  }
}
const md5 = (f) => execFileSync('md5sum', [f], { encoding: 'utf8' }).split(/\s+/)[0]

function check(f) {
  const rows = []
  const add = (name, pass, detail) => rows.push({ name, pass, detail })
  let info = {}
  try { info = probe(f) } catch (e) { add('ffprobe', false, String(e.message).slice(0, 60)); return { rows, ok: false } }
  const v = (info.streams || []).find(s => s.width) || {}
  const a = (info.streams || []).find(s => s.sample_rate) || {}
  const dur = Number(info.format?.duration || 0)
  const [num, den] = String(v.r_frame_rate || '0/1').split('/').map(Number)
  const fps = den ? num / den : 0
  const frames = Number(v.nb_read_frames || 0)

  add('codec', v.codec_name === 'h264', v.codec_name || '?')
  add('pix_fmt', v.pix_fmt === 'yuv420p', v.pix_fmt || '?')
  if (EXP.w) add('width', v.width === EXP.w, String(v.width))
  if (EXP.h) add('height', v.height === EXP.h, String(v.height))
  if (EXP.fps) add('fps', Math.abs(fps - EXP.fps) < 0.01, fps.toFixed(3))
  if (EXP.dur) add('duration', Math.abs(dur - EXP.dur) < 0.06, dur.toFixed(3))
  add('audio', !!a.sample_rate, a.sample_rate ? `${a.sample_rate}Hz/${a.channels}ch` : 'missing')

  const st = frameStats(f)
  add('not-black', st.lumaAvg > 8, `luma avg ${st.lumaAvg.toFixed(1)} / max ${st.lumaMax.toFixed(1)}`)
  add('has-motion', st.motionAvg > 1.5, `相邻秒像素差 ${st.motionAvg.toFixed(2)}（0–255）`)
  add('frame-variety', st.distinct >= Math.ceil(st.n * 0.9), `${st.distinct} 个不同帧 / ${st.n} 采样`)

  const ok = rows.every(r => r.pass || (!strict && !['codec', 'pix_fmt', 'audio', 'not-black'].includes(r.name)))
  return { rows, ok, info: { dur, fps, frames, md5: md5(f), size: Number(info.format?.size || 0) } }
}

const files = fs.statSync(target).isDirectory()
  ? fs.readdirSync(target).filter(f => f.endsWith('.mp4')).sort().map(f => path.join(target, f))
  : [target]
if (files.length === 0) { console.error('没有找到 mp4'); process.exit(2) }

let bad = 0
for (const f of files) {
  const { rows, ok, info } = check(f)
  console.log(`\n${path.basename(f)}  ${ok ? '✅ PASS' : '❌ FAIL'}  ${info ? `${info.dur.toFixed(2)}s / ${info.fps.toFixed(2)}fps / ${info.frames} 帧 / ${(info.size / 1048576).toFixed(1)}MB / md5 ${info.md5}` : ''}`)
  for (const r of rows) console.log(`   ${r.pass ? 'ok  ' : 'FAIL'}  ${r.name.padEnd(14)} ${r.detail}`)
  if (!ok) bad++
}
console.log(`\n${files.length} 个文件，${bad} 个未通过`)
process.exit(bad ? 1 : 0)
