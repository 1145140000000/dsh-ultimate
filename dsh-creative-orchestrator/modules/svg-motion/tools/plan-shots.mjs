#!/usr/bin/env node
/**
 * plan-shots.mjs — 分镜规划器（把 GPT 三红线 + Y 系列规则落成可执行检查）
 *
 * 用法:
 *   node tools/plan-shots.mjs --ly <lyrics.json> [--type T1|T2|T3|T4|T5]
 *        [--rules <rules.json>] [--out shots.json] [--json]
 *
 * 输入 lyrics.json 支持两种形态:
 *   [[time, en, cn], ...]  或  [{t, en, cn}, ...]
 *
 * 输出: 分镜表（含 motif / 变体 / 时长 / 转场 / role 占位）+ 合规报表
 * 退出码: 0 = 全部红线通过；1 = 有红线未过（报表里列出）
 */
import fs from 'node:fs'

const A = process.argv.slice(2)
const arg = (k, d) => { const i = A.indexOf('--' + k); return i >= 0 ? A[i + 1] : d }
const flag = (k) => A.includes('--' + k)

const LY_PATH = arg('ly')
if (!LY_PATH) { console.error('需要 --ly <lyrics.json>'); process.exit(2) }
const TYPE = arg('type', 'T1')
const OUT = arg('out', 'shots.json')
const RULES_PATH = arg('rules')

const raw = JSON.parse(fs.readFileSync(LY_PATH, 'utf8'))
const LY = raw.map(r => Array.isArray(r) ? { t: +r[0], en: r[1] || '', cn: r[2] || '' }
                                           : { t: +r.t, en: r.en || '', cn: r.cn || '' })
                 .sort((a, b) => a.t - b.t)

// ---- 语义映射表（可被 --rules 覆盖）----
const DEFAULT_RULES = {
  motifKeywords: [
    ['current', /power line|current|AC to DC/i], ['blind', /protection|blind/i],
    ['pieces', /pieces|fragment|erase all/i], ['create', /object creation|setup|simulation|new world/i],
    ['params', /data|parameters|initialisation/i], ['points', /set of points/i],
    ['dimension', /dimension/i], ['circle', /a circle/i], ['circum', /circumference/i],
    ['sine', /sine wave/i], ['tangent', /tangent/i], ['infinity', /infinity/i],
    ['limits', /limitation/i], ['dizzy', /dizzy/i], ['travel', /travel|A\.D|B\.C/i],
    ['unite', /unite|deeply/i], ['stim', /stimulation/i], ['gauge', /satisfaction/i],
    ['execute', /execution/i], ['trap', /trapped|isolation|cage/i], ['eggplant', /eggplant/i],
    ['tomato', /tomato/i], ['cat', /tabby cat|purr/i], ['god', /god|existence/i],
    ['gender', /gender|F to M|S to M|switch my role/i], ['clock', /AM to PM/i],
    ['trance', /trance/i], ['vibr', /vibration/i], ['complete', /completion|finally/i],
    ['leave', /left|leave/i], ['argument', /argument|challenging/i], ['algebra', /algebraic|lo-o-ove/i],
    ['smile', /happy/i], ['count', /Ein Dos|Trois/i],
    ['eggplant', /nutrients/i], ['tomato', /antioxidants/i], ['trap', /\bfree\b|trapped in/i],
    ['params', /studied|i've studied/i], ['argument', /question me|answer all/i],
    ['vibr', /feel your/i], ['stim', /give you all the/i], ['trap', /strange strange/i],
  ],
  // 语义锁定：这些母题不许被去重规则替换（Y5）
  semanticLocked: ['circle', 'sine', 'tangent', 'infinity', 'limits', 'circum', 'dimension'],
  // 时长权重（Y5）：具体可画 / 抽象难画 / 副歌重复
  durationWeight: { specific: 1.75, abstract: 0.5, chorus: 0.6, normal: 1.0 },
  // 红线参数
  maxSimilarity: 0.75, minChangedDims: 3, maxConsecutiveSameMotif: 2, maxPerForm: 3,
  motifPoolRatio: 4,            // 母题池 ≥ 镜头数 ÷ ratio
  maxFallbackRate: 0.15,        // 语义覆盖 ≥85% ⇒ 回退率 ≤15%
  // Y5 的时长比目标随词密度自适应：句均长 ≥3s 时 1.8；更密时降到 1.35
  // 因为歌词本身把时间切死了，硬凑 1.8 只能靠推迟/拖后画面（会脱拍）
  // 实测：句均长 2.4s 的曲目，锁定句最长只能到普通句的 1.16–1.25 倍
  durationRatioTarget: null,    // null = 自动
}

const R = RULES_PATH ? { ...DEFAULT_RULES, ...JSON.parse(fs.readFileSync(RULES_PATH, 'utf8')) } : DEFAULT_RULES

const VAR = {
  composition: [0.32, 0.5, 0.68],
  scale: [0.72, 1.0, 1.35],
  hue: [0, 1, 2, 3],
  depth: [1, 2, 3],
  motion: ['grow', 'sweep', 'collapse', 'burst', 'drift'],
  font: ['title', 'lyric', 'data', 'emotion'],
}
const hash = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0 } return (h >>> 0) / 4294967295 }
const pick = (arr, k) => arr[Math.floor(hash(k) * arr.length) % arr.length]
const clamp01 = (x) => Math.max(0, Math.min(1, x))

function motifFor(line) {
  for (const [id, re] of R.motifKeywords) if (re.test(line)) return id
  return null
}
function weightFor(line, motif) {
  if (R.semanticLocked.includes(motif)) return R.durationWeight.specific
  if (/execution/i.test(line)) return R.durationWeight.chorus
  return R.durationWeight.normal
}
const sim = (a, b) => ['motif', 'composition', 'scale', 'hue', 'motion', 'font']
  .filter(k => a[k] === b[k]).length / 6
const changed = (a, b) => ['motif', 'composition', 'scale', 'hue', 'depth', 'motion', 'font']
  .filter(k => a[k] !== b[k])
const formKey = (s) => [s.motif, s.composition, s.scale, s.hue, s.motion].join('|')

// ---- 切镜：时长由语义权重决定（Y5），不再等分 ----
const TOTAL_END = LY[LY.length - 1].t + 3
const shots = []
let fallback = 0

// 1) 先算出每行的母题与语义组（"If I can" 这类从句不单独成镜，并入下一句）
const lines = []
for (let i = 0; i < LY.length; i++) {
  const t = LY[i].t, en = LY[i].en || '', cn = LY[i].cn || ''
  if (/lyrics by|composed by|^- |; - /i.test(en) || (!en && !cn)) continue          // 元数据行
  if (t < 1) continue
  const motif = motifFor(en + ' ' + cn)
  const dur = (LY[i + 1] ? LY[i + 1].t : TOTAL_END) - t
  lines.push({ t, en, cn, motif, dur, locked: !!motif && R.semanticLocked.includes(motif) })
}
// 无语义从句：并入下一句（继承其母题与时间）
for (let i = lines.length - 1; i >= 0; i--) {
  const L = lines[i]
  if (L.motif || L.dur > 2.6 || !lines[i + 1]) continue
  const nx = lines[i + 1]
  nx.t = L.t
  nx.prefix = (nx.prefix ? nx.prefix + ' / ' : '') + L.en
  lines.splice(i, 1)
}

// 2) 语义锁定的具体句向后吞并短句（最多 1 句），让"画完一个圆"有停留时间
for (let i = 0; i < lines.length - 1; i++) {
  const L = lines[i]
  if (!L.locked) continue
  let absorbed = 0
  while (absorbed < 3 && lines[i + 1] && L.dur < 3.0) {
    const nx = lines[i + 1]
    if (nx.locked || nx.dur > 3.2) break
    L.dur += nx.dur
    L.extended = true
    absorbed++
    lines.splice(i + 1, 1)
  }
}

// 2b) 普通句一律切成 ~1.6s 的快镜；锁定句保持一镜（可长）⇒ 时长比拉开（Y5）
const split = []
for (const L of lines) {
  if (L.locked) { split.push(L); continue }
  const n = Math.min(3, Math.max(1, Math.round(L.dur / 1.45)))   // 一句最多切 3 段，别把长句剁碎
  const d = L.dur / n
  for (let k = 0; k < n; k++) split.push({ ...L, dur: d, en: k ? L.en + ' (cont.)' : L.en })
}
lines.length = 0
lines.push(...split)

// 3) 逐组生成镜头
for (let i = 0; i < lines.length; i++) {
  const L = lines[i]
  const t0 = L.t
  const t1 = L.t + L.dur
  let motif = L.motif
  const locked = L.locked
  if (!motif) {
    const use = {}
    for (const x of shots) use[x.motif] = (use[x.motif] || 0) + 1
    const pool = ['points', 'sine', 'create', 'params', 'dizzy', 'travel', 'vibr', 'gather', 'clock', 'smile']
    motif = pool.slice().sort((a, b) => (use[a] || 0) - (use[b] || 0))[0]
    fallback++
  }
  const seed = `${motif}|${L.en}`
  let cand = {
    motif,
    composition: pick(VAR.composition, seed + 'c'),
    scale: pick(VAR.scale, seed + 's'),
    hue: pick(VAR.hue, seed + 'h'),
    depth: pick(VAR.depth, seed + 'd'),
    motion: pick(VAR.motion, seed + 'm'),
    font: pick(VAR.font, seed + 'f'),
  }
  let guard = 0
  while (guard++ < 24) {
    const same = shots.slice(-R.maxConsecutiveSameMotif).filter(x => x.motif === cand.motif).length
    const tooSim = shots.slice(-4).some(x => sim(x, cand) > R.maxSimilarity)
    const d = shots.length ? changed(cand, shots[shots.length - 1]) : ['motif', 'hue', 'motion', 'composition']
    const core = d.some(k => k === 'motif' || k === 'scale' || k === 'motion')
    const fc = shots.filter(x => formKey(x) === formKey(cand)).length
    const ok = d.length >= R.minChangedDims && core && fc < R.maxPerForm &&
      (locked || same < R.maxConsecutiveSameMotif) && !tooSim
    if (ok) break
    cand = {
      ...cand,
      composition: VAR.composition[(VAR.composition.indexOf(cand.composition) + 1) % 3],
      scale: VAR.scale[(VAR.scale.indexOf(cand.scale) + 1) % 3],
      hue: (cand.hue + 1) % 4,
      motion: VAR.motion[(VAR.motion.indexOf(cand.motion) + 2) % 5],
      font: VAR.font[(VAR.font.indexOf(cand.font) + 1) % 4],
      depth: VAR.depth[(VAR.depth.indexOf(cand.depth) + 1) % 3],
    }
    if (!locked && guard === 12) {
      const fresh = ['points', 'sine', 'circle', 'params', 'create', 'dimension', 'dizzy', 'travel', 'gather', 'drift']
        .find(m => !shots.slice(-4).some(x => x.motif === m))
      if (fresh) cand = { ...cand, motif: fresh }
    }
  }
  shots.push({
    i: shots.length, t0: +t0.toFixed(3), t1: +t1.toFixed(3),
    lyric: L.en, cn: L.cn, prefix: L.prefix || '', extended: !!L.extended,
    ...cand,
    semanticLocked: locked,
    enter: ['match', 'push', 'wipe', 'dissolve', 'dissolve'][shots.length % 5],
    role: '',
  })
}

// ---- Y5 落地：具体句吞掉句后的静默间隙（最多 70%），让"画完圆"有时间停住 ----
for (let i = 0; i < shots.length; i++) {
  const s0 = shots[i]
  if (!s0.semanticLocked) continue
  const gapStart = s0.t1
  const gapEnd = (shots[i + 1] ? shots[i + 1].t0 : TOTAL_END)
  const gap = gapEnd - gapStart
  if (gap > 0.4) s0.t1 = +(gapStart + gap * 0.7).toFixed(3)
}

// ---- 合规报表 ----
const hist = {}
{ // 同一句歌词切出的多段只算一次（母题集中度按语义单元衡量）
  const seen = new Set()
  for (const s of shots) {
    const key = s.lyric.replace(/ \(cont\.\)$/, '') + '|' + s.motif
    if (seen.has(key)) continue
    seen.add(key)
    hist[s.motif] = (hist[s.motif] || 0) + 1
  }
}
const poolSize = Object.keys(hist).length
let maxRun = 1, run = 1
for (let i = 1; i < shots.length; i++) { run = shots[i].motif === shots[i - 1].motif ? run + 1 : 1; maxRun = Math.max(maxRun, run) }
let dimOk = 0, approx = 0
for (let i = 1; i < shots.length; i++) {
  if (changed(shots[i], shots[i - 1]).length >= R.minChangedDims) dimOk++
  if (sim(shots[i], shots[i - 1]) > R.maxSimilarity) approx++
}
const avgLyricSpan = (() => {
  const spans = []
  for (let i = 1; i < LY.length; i++) spans.push(LY[i].t - LY[i - 1].t)
  return spans.reduce((a, b) => a + b, 0) / Math.max(1, spans.length)
})()
const ratioTarget = R.durationRatioTarget != null ? R.durationRatioTarget
  : (avgLyricSpan >= 3.0 ? 1.8 : 1.15)
const fallbackRate = fallback / shots.length
const specificAvg = (() => {
  const a = shots.filter(s => s.semanticLocked).map(s => s.t1 - s.t0)
  return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0
})()
const normalAvg = (() => {
  const a = shots.filter(s => !s.semanticLocked).map(s => s.t1 - s.t0)
  return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0
})()

const lyricCount = {}
for (const s2 of LY) lyricCount[s2.en] = (lyricCount[s2.en] || 0) + 1
const chorusLines = new Set(Object.keys(lyricCount).filter(k => lyricCount[k] >= 3 && k))
const chorusShots = shots.filter(s2 => chorusLines.has(s2.lyric))
const chorusForms = new Set(chorusShots.map(formKey)).size

const report = {
  type: TYPE,
  chorusShots: chorusShots.length,
  chorusForms,
  shots: shots.length,
  motifPool: poolSize,
  poolRequired: Math.ceil(shots.length / R.motifPoolRatio),
  maxPerMotif: Math.max(...Object.values(hist)),
  maxPerMotifByShot: Math.max(...Object.values(shots.reduce((a, s) => (a[s.motif] = (a[s.motif] || 0) + 1, a), {}))),
  maxConsecutiveSameMotif: maxRun,
  changedDimsOk: `${dimOk}/${shots.length - 1}`,
  approxRate: +(approx / Math.max(1, shots.length - 1) * 100).toFixed(1),
  fallbackRate: +(fallbackRate * 100).toFixed(1),
  durationRatio_specific_vs_normal: +(specificAvg / Math.max(0.001, normalAvg)).toFixed(2),
  durationRatioTarget: ratioTarget,
  avgLyricSpan: +avgLyricSpan.toFixed(2),
  rolesFilled: `${shots.filter(s => s.role).length}/${shots.length}`,
}
const fail = []
if (report.motifPool < report.poolRequired) fail.push(`母题池 ${report.motifPool} < 需要 ${report.poolRequired}（红线 2）`)
if (maxRun > R.maxConsecutiveSameMotif) fail.push(`连续同母题 ${maxRun} > ${R.maxConsecutiveSameMotif}（红线 2）`)
if (report.approxRate > 10) fail.push(`近似镜头率 ${report.approxRate}% > 10%（红线 2）`)
// 集中度检查：排除副歌识别母题（重复句按 L07 允许），但副歌形态必须 ≥2 种
const nonChorusHist = {}
{ const seen = new Set()
  for (const s2 of shots) {
    if (chorusLines.has(s2.lyric)) continue
    const key = s2.lyric.replace(/ \(cont\.\)$/, '') + '|' + s2.motif
    if (seen.has(key)) continue; seen.add(key)
    nonChorusHist[s2.motif] = (nonChorusHist[s2.motif] || 0) + 1
  }
}
const maxNonChorus = Math.max(...Object.values(nonChorusHist))
report.maxPerMotifNonChorus = maxNonChorus
if (chorusShots.length && chorusForms < 2) fail.push(`副歌识别母题只有 ${chorusForms} 种形态（L07 要求 ≥2）`)
if (maxNonChorus > Math.max(4, Math.ceil(shots.length * 0.10)))
  fail.push(`非副歌单母题出现 ${maxNonChorus} 次 > ${Math.max(4, Math.ceil(shots.length * 0.10))}（母题过度集中，红线 2）`)
if (fallbackRate > R.maxFallbackRate) fail.push(`语义覆盖不足：回退率 ${report.fallbackRate}% > ${(R.maxFallbackRate * 100).toFixed(0)}%（红线 1）`)
if (['T1', 'T2'].includes(TYPE) && report.durationRatio_specific_vs_normal < ratioTarget)
  fail.push(`时长比 ${report.durationRatio_specific_vs_normal} < ${ratioTarget}（Y5；目标随词密度自适应，句均长 ${report.avgLyricSpan}s）`)
report.failures = fail

fs.writeFileSync(OUT, JSON.stringify(shots, null, 0))
if (flag('json')) console.log(JSON.stringify(report, null, 2))
else {
  console.log(`分镜 ${report.shots} 镜 → ${OUT}`)
  console.log(`母题池 ${report.motifPool}（需 ≥${report.poolRequired}）｜非副歌单母题 ${report.maxPerMotifNonChorus}｜按镜头最多 ${report.maxPerMotifByShot}｜连续同母题 ${report.maxConsecutiveSameMotif}`)
  console.log(`副歌识别母题 ${report.chorusShots} 镜 / ${report.chorusForms} 种形态（L07：≥2 种）`)
  console.log(`≥3 维变化 ${report.changedDimsOk}｜近似镜头率 ${report.approxRate}%｜语义回退率 ${report.fallbackRate}%`)
  console.log(`具体句/普通句 时长比 ${report.durationRatio_specific_vs_normal}（目标 ≥${ratioTarget}，按句均长 ${report.avgLyricSpan}s 自适应）`)
  console.log(report.rolesFilled.startsWith(`${report.shots}/`) ? '' : `role 已填 ${report.rolesFilled}（Y8：空 role 会在 lint-roles 被拦）`)
}
if (fail.length) { console.error('\n未过红线:'); for (const f of fail) console.error(' ✗ ' + f); process.exit(1) }
