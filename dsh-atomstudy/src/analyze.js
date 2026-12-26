/**
 * atomstudy · 视频分析内核（analyze.js）
 *
 * 职责：ffprobe / ffmpeg 流水线 —— 探测环境与视频元数据、检测镜头切点、
 * 按「初—中—末」三点给出抽帧计划、真实抽帧、用抽样帧的原始像素算运动量 /
 * 亮度 / 饱和度 / 色板 / 对比度，最后交给 params.js 组装成风格卡。
 *
 * 设计要点（对应提示词里的「快、准、省」）：
 *   - 连续动效不逐帧解析：每个镜头只取 first / mid / last 三个点，中间状态少采；
 *   - 运动量是真实数值：把视频按固定采样率缩到 64x36 的 rgb24 原始帧，逐像素算
 *     亮度差，取相邻抽样帧的平均绝对差（0–255 标度），不是估算、不是编造；
 *   - 算不出的维度（推拉/摇移/字体/后处理）一律 null 并在待办里登记，
 *     由视觉模型或人工补齐，本模块不做任何猜测。
 *
 * 红线：所有外部命令一律 execFile(bin, argsArray)，不把参数拼进 shell 字符串；
 * 不联网；不新增 npm 依赖。
 *
 * @module dsh-atomstudy/analyze
 */

import { execFile } from 'node:child_process'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { buildStyleCard, validateCard } from './params.js'

const FFMPEG = 'ffmpeg'
const FFPROBE = 'ffprobe'
const MAX_BUFFER = 32 * 1024 * 1024
const CMD_TIMEOUT_MS = 120000

/** 抽样帧尺寸：够算统计量，又不至于让原始像素传输变大。 */
const SAMPLE_W = 64
const SAMPLE_H = 36
const SAMPLE_FRAME_BYTES = SAMPLE_W * SAMPLE_H * 3

// ---------------------------------------------------------------------------
// 进程执行
// ---------------------------------------------------------------------------

/** 在 PATH 里找可执行文件；找不到就把名字原样交给 execFile（让系统再试一次）。 */
function resolveBin(name) {
  const dirs = String(process.env.PATH || '').split(path.delimiter).filter(Boolean)
  for (const dir of dirs) {
    const candidate = path.join(dir, name)
    try {
      if (fs.statSync(candidate).isFile()) return candidate
    } catch {
      /* 该目录下没有，继续 */
    }
  }
  return name
}

/** 跑一条命令并收集文本输出。永远 resolve，不抛。 */
function runText(bin, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(
      bin,
      args,
      {
        maxBuffer: MAX_BUFFER,
        timeout: opts.timeoutMs || CMD_TIMEOUT_MS,
        encoding: 'utf8',
        windowsHide: true,
      },
      (err, stdout, stderr) => {
        resolve({
          ok: !err,
          code: err && typeof err.code === 'number' ? err.code : err ? 1 : 0,
          stdout: typeof stdout === 'string' ? stdout : '',
          stderr: typeof stderr === 'string' ? stderr : '',
          error: err ? String(err.message || err) : null,
        })
      },
    )
  })
}

/** 跑一条命令并收集二进制输出（rawvideo / 抽帧用）。 */
function runBuffer(bin, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(
      bin,
      args,
      {
        maxBuffer: MAX_BUFFER,
        timeout: opts.timeoutMs || CMD_TIMEOUT_MS,
        encoding: 'buffer',
        windowsHide: true,
      },
      (err, stdout, stderr) => {
        resolve({
          ok: !err,
          code: err && typeof err.code === 'number' ? err.code : err ? 1 : 0,
          stdout: Buffer.isBuffer(stdout) ? stdout : Buffer.alloc(0),
          stderr: Buffer.isBuffer(stderr) ? stderr.toString('utf8') : String(stderr || ''),
          error: err ? String(err.message || err) : null,
        })
      },
    )
  })
}

/** 数字裁剪。 */
function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo
  return Math.min(hi, Math.max(lo, v))
}

/** 四舍五入到 n 位；非有限值 → null。 */
function round(v, n = 2) {
  const x = Number(v)
  if (!Number.isFinite(x)) return null
  return Number(x.toFixed(n))
}

/** 有限数判定。 */
function isNum(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

/** 均值。 */
function meanOf(list) {
  if (!list.length) return 0
  let sum = 0
  for (const v of list) sum += v
  return sum / list.length
}

/** 分位数（线性插值）。 */
function percentileOf(list, p) {
  if (!list.length) return 0
  const arr = list.slice().sort((a, b) => a - b)
  const idx = (arr.length - 1) * p
  const lo = Math.floor(idx)
  const hi = Math.ceil(idx)
  if (lo === hi) return arr[lo]
  return arr[lo] + (arr[hi] - arr[lo]) * (idx - lo)
}

// ---------------------------------------------------------------------------
// 1. 环境与素材探测
// ---------------------------------------------------------------------------

/** 取 ffmpeg / ffprobe 的版本号（首行第一个 token 之后的版本串）。 */
async function binInfo(name) {
  const binPath = resolveBin(name)
  const r = await runText(binPath, ['-version'], { timeoutMs: 15000 })
  if (!r.ok) {
    return { ok: false, path: r.code === 127 ? null : binPath, version: null, error: r.error }
  }
  const first = (r.stdout.split('\n')[0] || '').trim()
  const m = first.match(/version\s+(\S+)/i)
  return { ok: true, path: binPath, version: m ? m[1] : first || null }
}

/**
 * 探测本机 ffmpeg / ffprobe 可用性与版本。
 * @returns {Promise<{ok:boolean, ffmpeg:object, ffprobe:object}>}
 */
export async function probeEnv() {
  const [ffmpeg, ffprobe] = await Promise.all([binInfo(FFMPEG), binInfo(FFPROBE)])
  return { ok: ffmpeg.ok && ffprobe.ok, ffmpeg, ffprobe }
}

/** 把 "30/1" 这样的分数帧率解析成数字。 */
function parseRate(text) {
  if (!text || typeof text !== 'string') return null
  const [a, b] = text.split('/')
  const num = Number(a)
  const den = b === undefined ? 1 : Number(b)
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null
  const fps = num / den
  return Number.isFinite(fps) && fps > 0 ? fps : null
}

/**
 * 用 ffprobe 读视频元数据。
 * @param {string} videoPath
 * @returns {Promise<object>} {ok, path, durationSec, fps, width, height, codec, bitrateKbps, hasAudio}
 */
export async function probeVideo(videoPath) {
  const empty = {
    ok: false,
    path: videoPath,
    durationSec: null,
    fps: null,
    width: null,
    height: null,
    codec: null,
    bitrateKbps: null,
    hasAudio: null,
    error: null,
  }
  if (typeof videoPath !== 'string' || !videoPath) return { ...empty, error: 'path 为空' }

  const r = await runText(resolveBin(FFPROBE), [
    '-v',
    'error',
    '-print_format',
    'json',
    '-show_format',
    '-show_streams',
    videoPath,
  ])
  if (!r.ok) return { ...empty, error: r.error || r.stderr.slice(0, 400) }

  let parsed
  try {
    parsed = JSON.parse(r.stdout)
  } catch {
    return { ...empty, error: 'ffprobe 输出不是合法 JSON' }
  }

  const streams = Array.isArray(parsed.streams) ? parsed.streams : []
  const v = streams.find((s) => s.codec_type === 'video')
  const a = streams.find((s) => s.codec_type === 'audio')
  if (!v) return { ...empty, error: '没有视频流' }

  const fmt = parsed.format && typeof parsed.format === 'object' ? parsed.format : {}
  const dur = Number(fmt.duration ?? v.duration)
  const bitrate = Number(fmt.bit_rate ?? v.bit_rate)

  return {
    ok: true,
    path: videoPath,
    durationSec: Number.isFinite(dur) && dur > 0 ? Number(dur.toFixed(3)) : null,
    fps: parseRate(v.avg_frame_rate) || parseRate(v.r_frame_rate),
    width: Number.isFinite(Number(v.width)) ? Number(v.width) : null,
    height: Number.isFinite(Number(v.height)) ? Number(v.height) : null,
    codec: typeof v.codec_name === 'string' ? v.codec_name : null,
    bitrateKbps: Number.isFinite(bitrate) && bitrate > 0 ? Math.round(bitrate / 1000) : null,
    hasAudio: Boolean(a),
    error: null,
  }
}

// ---------------------------------------------------------------------------
// 2. 切点检测
// ---------------------------------------------------------------------------

/**
 * 由切点时间构造镜头表；短于 minShotSec 的镜头并入前一个。
 * @param {number[]} cutSecs 切点秒数（升序）
 * @param {number} durationSec
 * @param {number} minShotSec
 */
function buildShots(cutSecs, durationSec, minShotSec) {
  const kept = [0]
  for (const sec of cutSecs) {
    if (!Number.isFinite(sec)) continue
    if (sec <= 0.05 || sec >= durationSec - 0.05) continue
    if (sec - kept[kept.length - 1] < minShotSec) continue
    kept.push(sec)
  }
  if (kept.length > 1 && durationSec - kept[kept.length - 1] < minShotSec) kept.pop()

  const shots = []
  for (let i = 0; i < kept.length; i += 1) {
    const startSec = kept[i]
    const endSec = i + 1 < kept.length ? kept[i + 1] : durationSec
    shots.push({
      index: i,
      startSec: round(startSec, 3),
      endSec: round(endSec, 3),
      durSec: round(endSec - startSec, 3),
    })
  }
  return shots
}

/**
 * 用 ffmpeg 的 scene 分数检测硬切。
 * 实现：select 过滤 + metadata=print，从 stdout 读 pts_time 与 lavfi.scene_score，
 * 得分是 ffmpeg 自己算的，不是本模块估的。
 *
 * @param {string} videoPath
 * @param {{threshold?:number, minShotSec?:number}} [opts]
 * @returns {Promise<{cuts:{sec:number,score:number}[], shots:object[], durationSec:number}>}
 */
export async function detectCuts(videoPath, opts = {}) {
  const threshold = isNum(opts.threshold) ? clamp(opts.threshold, 0.01, 0.99) : 0.3
  const minShotSec = isNum(opts.minShotSec) ? clamp(opts.minShotSec, 0.05, 60) : 0.4

  const probe = opts.durationSec ? { durationSec: opts.durationSec } : await probeVideo(videoPath)
  const durationSec = isNum(probe.durationSec) ? probe.durationSec : 0

  const r = await runText(resolveBin(FFMPEG), [
    '-v',
    'info',
    '-nostdin',
    '-i',
    videoPath,
    '-filter:v',
    `select='gt(scene,${threshold})',metadata=print:file=-`,
    '-an',
    '-f',
    'null',
    '-',
  ])

  if (!r.ok && !r.stdout) {
    return { cuts: [], shots: durationSec > 0 ? buildShots([], durationSec, minShotSec) : [], durationSec, error: r.error }
  }

  // 输出形如：
  //   frame:0    pts:49152   pts_time:3.2
  //   lavfi.scene_score=0.581436
  const cuts = []
  const re = /pts_time:([0-9.]+)\s*\n\s*lavfi\.scene_score=([0-9.]+)/g
  let m = re.exec(r.stdout)
  while (m) {
    const sec = Number(m[1])
    const score = Number(m[2])
    if (Number.isFinite(sec) && sec > 0) cuts.push({ sec: round(sec, 3), score: round(score, 4) })
    m = re.exec(r.stdout)
  }
  cuts.sort((x, y) => x.sec - y.sec)

  const shots = durationSec > 0 ? buildShots(cuts.map((c) => c.sec), durationSec, minShotSec) : []
  return { cuts, shots, durationSec, threshold, minShotSec }
}

// ---------------------------------------------------------------------------
// 3. 「初—中—末」抽帧计划
// ---------------------------------------------------------------------------

/** 单个镜头内的采样点：按照数量给出 first / mid / last 组合。 */
function pointsForShot(shot, count) {
  const start = shot.startSec
  const dur = shot.durSec
  const inset = Math.min(0.2, dur * 0.12)
  const first = start + inset
  const mid = start + dur / 2
  const last = shot.endSec - inset
  if (count <= 1) return [[mid, 'mid']]
  if (count === 2) return [[first, 'first'], [last, 'last']]
  return [[first, 'first'], [mid, 'mid'], [last, 'last']]
}

/** 等间隔挑选 k 个元素（用于 maxSamples 不够分时缩镜头数，而不是砍掉每镜头的三点）。 */
function pickEven(list, k) {
  if (k >= list.length) return list.slice()
  if (k <= 1) return [list[0]]
  const out = []
  for (let i = 0; i < k; i += 1) {
    out.push(list[Math.round((i * (list.length - 1)) / (k - 1))])
  }
  return out
}

/**
 * 由镜头表生成抽帧计划。
 * 规则固定为「初—中—末」：每镜头优先 3 点；总点数受 maxSamples 约束时，
 * 减少参与抽样的镜头数（镜头是采样单位），不把单个镜头砍成 1 点。
 */
function planFromShots(shots, { perShot = 3, maxSamples = 24 } = {}) {
  const rule = `first-mid-last:perShot=${perShot},maxSamples=${maxSamples}`
  if (!Array.isArray(shots) || !shots.length) return { rule, total: 0, timestamps: [] }

  const per = clamp(Math.round(perShot), 1, 3)
  const cap = clamp(Math.round(maxSamples), 1, 512)
  const maxShots = Math.max(1, Math.floor(cap / per))
  const selected = shots.length <= maxShots ? shots : pickEven(shots, maxShots)

  const timestamps = []
  for (const shot of selected) {
    for (const [sec, role] of pointsForShot(shot, per)) {
      timestamps.push({ sec: round(sec, 3), role, shotIndex: shot.index })
    }
  }
  return { rule, total: timestamps.length, timestamps }
}

/**
 * 生成「初—中—末」抽帧计划。
 * @param {string} videoPath
 * @param {{mode?:string, perShot?:number, maxSamples?:number, threshold?:number, minShotSec?:number}} [opts]
 * @returns {Promise<{rule:string,total:number,timestamps:object[]}>}
 */
export async function samplePlan(videoPath, opts = {}) {
  const perShot = isNum(opts.perShot) ? opts.perShot : 3
  const maxSamples = isNum(opts.maxSamples) ? opts.maxSamples : 24
  const cut = await detectCuts(videoPath, opts)
  const plan = planFromShots(cut.shots, { perShot, maxSamples })
  return { ...plan, shots: cut.shots, cuts: cut.cuts, durationSec: cut.durationSec }
}

// ---------------------------------------------------------------------------
// 4. 抽帧
// ---------------------------------------------------------------------------

/**
 * 按时间点抽帧落盘（jpeg）。
 * @param {string} videoPath
 * @param {{outDir:string, timestamps:object[], width?:number}} opts
 * @returns {Promise<{frames:{sec:number,role:string,file:string,bytes:number}[], outDir:string}>}
 */
export async function extractFrames(videoPath, opts = {}) {
  const outDir = typeof opts.outDir === 'string' && opts.outDir ? opts.outDir : path.join(os.tmpdir(), 'atomstudy-frames')
  const width = isNum(opts.width) ? clamp(Math.round(opts.width), 160, 3840) : 960
  const stamps = Array.isArray(opts.timestamps) ? opts.timestamps : []

  await fsp.mkdir(outDir, { recursive: true })

  const frames = []
  for (let i = 0; i < stamps.length; i += 1) {
    const t = stamps[i] || {}
    const sec = Number(t.sec)
    if (!Number.isFinite(sec) || sec < 0) continue
    const file = path.join(outDir, `frame_${String(i + 1).padStart(3, '0')}_${sec.toFixed(2)}.jpg`)
    const r = await runText(
      resolveBin(FFMPEG),
      [
        '-v',
        'error',
        '-nostdin',
        '-ss',
        sec.toFixed(3),
        '-i',
        videoPath,
        '-frames:v',
        '1',
        '-vf',
        `scale=${width}:-2`,
        '-q:v',
        '3',
        '-y',
        file,
      ],
      { timeoutMs: 60000 },
    )
    if (!r.ok) continue
    let bytes = 0
    try {
      bytes = (await fsp.stat(file)).size
    } catch {
      bytes = 0
    }
    frames.push({ sec: round(sec, 3), role: typeof t.role === 'string' ? t.role : 'mid', shotIndex: t.shotIndex, file, bytes })
  }

  return { frames, outDir }
}

// ---------------------------------------------------------------------------
// 5. 运动 / 亮度 / 色彩序列（真实像素）
// ---------------------------------------------------------------------------

/** 把 rgb 转成 0–255 亮度（BT.601 权重）。 */
function lumaOf(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

/**
 * 按固定采样率抽原始帧并逐帧算统计量。
 * 一条 ffmpeg 命令拿全部像素，后续全在内存里算，不再重复解码。
 *
 * @param {string} videoPath
 * @param {{samples?:number, durationSec?:number}} opts
 * @returns {Promise<{frames:object[], fps:number, width:number, height:number, error:string|null}>}
 */
async function frameStats(videoPath, opts = {}) {
  const durationSec = isNum(opts.durationSec) && opts.durationSec > 0 ? opts.durationSec : null
  const samples = isNum(opts.samples) ? clamp(Math.round(opts.samples), 4, 480) : 48
  // 采样率 = 目标样本数 / 时长；时长未知时退到 2fps。
  const fps = durationSec ? clamp(samples / durationSec, 0.1, 12) : 2

  const r = await runBuffer(resolveBin(FFMPEG), [
    '-v',
    'error',
    '-nostdin',
    '-i',
    videoPath,
    '-vf',
    `fps=${round(fps, 4)},scale=${SAMPLE_W}:${SAMPLE_H}`,
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgb24',
    '-',
  ])

  if (!r.stdout.length) {
    return { frames: [], fps, width: SAMPLE_W, height: SAMPLE_H, error: r.error || '未取到原始帧数据' }
  }

  const count = Math.floor(r.stdout.length / SAMPLE_FRAME_BYTES)
  const frames = []
  let prevLumaArr = null

  for (let i = 0; i < count; i += 1) {
    const base = i * SAMPLE_FRAME_BYTES
    const lumaArr = new Float32Array(SAMPLE_W * SAMPLE_H)
    const buckets = new Map()
    let satSum = 0

    for (let p = 0; p < SAMPLE_W * SAMPLE_H; p += 1) {
      const o = base + p * 3
      const R = r.stdout[o]
      const G = r.stdout[o + 1]
      const B = r.stdout[o + 2]
      const y = lumaOf(R, G, B)
      lumaArr[p] = y

      const mx = R > G ? (R > B ? R : B) : G > B ? G : B
      const mn = R < G ? (R < B ? R : B) : G < B ? G : B
      satSum += mx === 0 ? 0 : ((mx - mn) / mx) * 255

      // 4 bit/通道量化做色板统计（4096 桶，够用）
      const key = ((R >> 4) << 8) | ((G >> 4) << 4) | (B >> 4)
      buckets.set(key, (buckets.get(key) || 0) + 1)
    }

    let sum = 0
    for (let p = 0; p < lumaArr.length; p += 1) sum += lumaArr[p]
    const luma = sum / lumaArr.length

    let diff = 0
    if (prevLumaArr) {
      let acc = 0
      for (let p = 0; p < lumaArr.length; p += 1) acc += Math.abs(lumaArr[p] - prevLumaArr[p])
      diff = acc / lumaArr.length
    }

    frames.push({
      sec: round(i / fps, 3),
      luma,
      sat: satSum / (SAMPLE_W * SAMPLE_H),
      motion: diff,
      buckets,
    })
    prevLumaArr = lumaArr
  }

  return { frames, fps, width: SAMPLE_W, height: SAMPLE_H, error: null }
}

/** 由逐帧统计生成运动序列（首帧 motion 记 0，因为它没有前一帧可比）。 */
function buildSeries(statFrames) {
  return statFrames.map((f) => ({ sec: f.sec, motion: round(f.motion, 3), luma: round(f.luma, 2) }))
}

/** 运动/亮度汇总。 */
function buildMotionStats(series) {
  const motions = series.map((s) => s.motion).filter(isNum)
  const lumas = series.map((s) => s.luma).filter(isNum)
  const lumaMean = lumas.length ? meanOf(lumas) : null
  let lumaStd = null
  if (lumas.length && lumaMean !== null) {
    const variance = meanOf(lumas.map((v) => (v - lumaMean) ** 2))
    lumaStd = Math.sqrt(variance)
  }
  return {
    motionMean: motions.length ? round(meanOf(motions), 3) : null,
    motionP95: motions.length ? round(percentileOf(motions, 0.95), 3) : null,
    lumaMean: lumaMean === null ? null : round(lumaMean, 2),
    lumaStd: lumaStd === null ? null : round(lumaStd, 2),
  }
}

/** 由逐帧色彩桶汇总色板 / 饱和度 / 对比度。 */
function buildColorStats(statFrames) {
  if (!statFrames.length) {
    return { palette: [], saturation: null, contrast: null, lumaMean: null, lumaStd: null }
  }
  const total = new Map()
  let satSum = 0
  for (const f of statFrames) {
    satSum += f.sat
    for (const [k, v] of f.buckets) total.set(k, (total.get(k) || 0) + v)
  }
  const palette = [...total.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([key]) => {
      const r4 = (key >> 8) & 0xf
      const g4 = (key >> 4) & 0xf
      const b4 = key & 0xf
      // 取量化桶的中心值，比取左下角更接近真实主色
      const toHex = (v) => (v * 16 + 8).toString(16).padStart(2, '0')
      return `#${toHex(r4)}${toHex(g4)}${toHex(b4)}`
    })

  const lumas = statFrames.map((f) => f.luma)
  const lumaMean = meanOf(lumas)
  const lumaStd = Math.sqrt(meanOf(lumas.map((v) => (v - lumaMean) ** 2)))

  return {
    palette,
    saturation: round(satSum / statFrames.length, 2),
    contrast: round(lumaStd, 2),
    lumaMean: round(lumaMean, 2),
    lumaStd: round(lumaStd, 2),
  }
}

/**
 * 运动 / 亮度序列。
 * @param {string} videoPath
 * @param {{samples?:number}} [opts]
 * @returns {Promise<{series:{sec:number,motion:number,luma:number}[], stats:object}>}
 */
export async function motionSeries(videoPath, opts = {}) {
  const probe = isNum(opts.durationSec) ? { durationSec: opts.durationSec } : await probeVideo(videoPath)
  const st = await frameStats(videoPath, { samples: opts.samples, durationSec: probe.durationSec })
  const series = buildSeries(st.frames)
  const stats = buildMotionStats(series)
  return { series, stats, fps: round(st.fps, 3), error: st.error }
}

// ---------------------------------------------------------------------------
// 6. 总入口
// ---------------------------------------------------------------------------

/** 输出目录名里的素材名净化：只留安全字符。 */
function safeName(file) {
  const base = path.basename(String(file || 'video')).replace(/\.[^.]+$/, '')
  return base.replace(/[^\w\u4e00-\u9fa5.-]+/g, '_').slice(0, 60) || 'video'
}

/**
 * 分析一条视频：探测 → 切点 → 初/中/末抽帧 → 运动与色彩序列 → 风格卡。
 *
 * allowWrite=false 时不写用户目录：抽帧落在系统临时目录，算完即清理，
 * 风格卡完全由序列数值推出，不依赖落盘的图片。
 *
 * @param {string} videoPath
 * @param {{outDir?:string, allowWrite?:boolean, samples?:number, maxSamples?:number,
 *          perShot?:number, threshold?:number, minShotSec?:number, width?:number}} [opts]
 * @returns {Promise<object>} {video, shots, sampling, motion, styleCard, todo, evidence}
 */
export async function analyzeVideo(videoPath, opts = {}) {
  const startedAt = Date.now()
  const allowWrite = opts.allowWrite === true
  const outRoot = typeof opts.outDir === 'string' && opts.outDir ? opts.outDir : path.join(os.homedir(), '.dsh', 'atomstudy', 'out')
  const width = isNum(opts.width) ? opts.width : 960
  const maxSamples = isNum(opts.maxSamples) ? opts.maxSamples : 24
  const perShot = isNum(opts.perShot) ? opts.perShot : 3

  const env = await probeEnv()
  const video = await probeVideo(videoPath)
  if (!video.ok) {
    return {
      ok: false,
      video,
      shots: [],
      sampling: { rule: 'first-mid-last', total: 0, timestamps: [] },
      motion: { series: [], stats: {} },
      styleCard: null,
      todo: [],
      evidence: { steps: [], error: video.error, env },
    }
  }

  const cut = await detectCuts(videoPath, {
    threshold: opts.threshold,
    minShotSec: opts.minShotSec,
    durationSec: video.durationSec,
  })
  const plan = planFromShots(cut.shots, { perShot, maxSamples })

  // —— 抽帧：allowWrite=false 时落临时目录，用完即删 ——
  let framesDir = null
  let frames = []
  let framesCleaned = false
  try {
    if (allowWrite) {
      framesDir = path.join(outRoot, `${safeName(videoPath)}-${Date.now()}`)
      await fsp.mkdir(framesDir, { recursive: true })
    } else {
      framesDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'atomstudy-frames-'))
    }
    const ex = await extractFrames(videoPath, { outDir: framesDir, timestamps: plan.timestamps, width })
    frames = ex.frames
  } catch (err) {
    frames = []
  } finally {
    if (!allowWrite && framesDir) {
      try {
        await fsp.rm(framesDir, { recursive: true, force: true })
        framesCleaned = true
      } catch {
        framesCleaned = false
      }
    }
  }

  // —— 运动 / 亮度 / 色彩：真实像素 ——
  const samples = isNum(opts.samples) ? opts.samples : 48
  const st = await frameStats(videoPath, { samples, durationSec: video.durationSec })
  const series = buildSeries(st.frames)
  const stats = buildMotionStats(series)
  const colorStats = buildColorStats(st.frames)
  const sampledFps = round(st.fps, 3)

  const styleCard = buildStyleCard({
    video,
    cuts: cut.cuts,
    shots: cut.shots,
    motion: { series, stats },
    color: colorStats,
    sampling: plan,
  })
  const validation = validateCard(styleCard)

  const evidence = {
    steps: [
      `probe: ffprobe 读取元数据（${env.ffprobe.version || '未知版本'}）`,
      `cuts: ffmpeg select+metadata scene>${cut.threshold ?? 0.3}，检出 ${cut.cuts.length} 个硬切`,
      `sample: ${plan.rule}，共 ${plan.total} 点，落盘 ${frames.length} 帧`,
      `motion: ${st.frames.length} 帧 ${SAMPLE_W}x${SAMPLE_H} 原始像素逐帧差（采样率 ${sampledFps}fps）`,
      `card: buildStyleCard + validateCard → ${validation.ok ? 'ok' : 'errors=' + validation.errors.join('; ')}`,
    ],
    env,
    threshold: cut.threshold ?? null,
    minShotSec: cut.minShotSec ?? null,
    sampledFps,
    sampleFrames: st.frames.length,
    framesDir,
    framesWritten: frames.length,
    framesCleaned,
    allowWrite,
    validate: validation,
    elapsedMs: Date.now() - startedAt,
    generatedAt: new Date().toISOString(),
    todo: styleCard.todo,
  }

  return {
    ok: true,
    video,
    shots: cut.shots,
    sampling: { rule: plan.rule, total: plan.total, timestamps: plan.timestamps, cuts: cut.cuts, frames },
    motion: { series, stats, color: colorStats },
    styleCard,
    todo: styleCard.todo,
    evidence,
  }
}
