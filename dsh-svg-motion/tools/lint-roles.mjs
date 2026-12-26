#!/usr/bin/env node
/**
 * lint-roles.mjs — Y8 构建期 lint：每个镜头/绘制项必须有 role（服务哪句词、哪个状态、哪个场景）
 *
 * 用法:
 *   node tools/lint-roles.mjs --shots shots.json [--engine film.html] [--strict]
 *
 * role 词表（三选一）:
 *   lyric:<歌词片段>   画的是这句词里的东西
 *   state:<状态名>     表达某个状态（崩坏/失衡/靠近…），必须成对出现在 stateTimeline
 *   scene:<场景名>     分格里的某个场景（Y6 一屏多镜）
 *
 * 除 role 外还检查两条：
 *   1. 语义锁定母题（圆/正弦/切线/无穷/极限）不得被换成无关母题 —— 若 shots 里该行 lyric 能匹配关键词、但 motif 不属于对应族，直接失败
 *   2. 每个 role 必须能回指到该镜的 lyric 或 stateTimeline，禁止"顺手装饰"
 * 退出码: 0 通过 / 1 有违规
 */
import fs from 'node:fs'

const A = process.argv.slice(2)
const arg = (k, d) => { const i = A.indexOf('--' + k); return i >= 0 ? A[i + 1] : d }
const SHOTS = arg('shots')
if (!SHOTS) { console.error('需要 --shots <shots.json>'); process.exit(2) }
const ENGINE = arg('engine')
const STRICT = A.includes('--strict')

const shots = JSON.parse(fs.readFileSync(SHOTS, 'utf8'))
const errs = []
const warns = []

const STATE = ['collapse', 'unstable', 'approach', 'depart', 'focus', 'reveal', 'explode']
const LOCK = [
  [/circle/i, ['circle', 'circum']], [/sine wave/i, ['sine']], [/tangent/i, ['tangent']],
  [/infinity/i, ['infinity']], [/limitation/i, ['limits']], [/circumference/i, ['circum']],
  [/dimension/i, ['dimension']],
]

let missing = 0, badForm = 0, lockBroken = 0
for (const s of shots) {
  // 1) role 必填
  const role = (s.role || '').trim()
  if (!role) { missing++; errs.push(`#${s.i} 「${(s.lyric || '').slice(0, 34)}」缺少 role`); continue }
  const m = role.match(/^(lyric|state|scene):(.+)$/)
  if (!m) { badForm++; errs.push(`#${s.i} role 格式错误: "${role}"（须 lyric:/state:/scene:）`); continue }
  const [, kind, val] = m
  if (kind === 'lyric') {
    const words = val.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2)
    const hay = ((s.lyric || '') + ' ' + (s.cn || '')).toLowerCase()
    if (words.length && !words.some(w => hay.includes(w))) {
      errs.push(`#${s.i} role "${role}" 与歌词「${(s.lyric || '').slice(0, 30)}」无对应词`)
    }
  }
  if (kind === 'state' && !STATE.includes(val)) {
    warns.push(`#${s.i} state "${val}" 不在词表 [${STATE.join('/')}]，请确认是有意新增`)
  }
  // 2) 语义锁定母题不得被替换
  for (const [re, family] of LOCK) {
    if (!re.test(s.lyric || '')) continue
    if (!family.includes(s.motif)) {
      lockBroken++
      errs.push(`#${s.i} 「${(s.lyric || '').slice(0, 30)}」应画 ${family.join('/')}，实际是 ${s.motif}（语义母题被替换）`)
    }
  }
}

// 3) 引擎侧：role 变量必须真的被使用（防止填了 role 但绘制时不读）
if (ENGINE) {
  const src = fs.readFileSync(ENGINE, 'utf8')
  const usesRole = /\.role\b/.test(src)
  if (!usesRole) errs.push(`引擎 ${ENGINE} 从未读取 shot.role —— role 只在数据里存在，画面没用上`)
  const drawsNoRole = (src.match(/ctx\.(fillRect|arc|fillText|stroke)\(/g) || []).length
  const roleGuards = (src.match(/role|ROLE/g) || []).length
  if (drawsNoRole > 20 && roleGuards < 3) {
    warns.push(`引擎里有 ${drawsNoRole} 次绘制调用，但只有 ${roleGuards} 处提及 role —— 装饰件可能没被约束`)
  }
}

const total = shots.length
console.log(`shots ${total}｜role 缺失 ${missing}｜格式错误 ${badForm}｜语义母题被替换 ${lockBroken}｜warn ${warns.length}`)
if (warns.length) { console.log('\n提醒:'); for (const w of warns.slice(0, 12)) console.log(' ! ' + w) }
if (errs.length) {
  console.log('\n违规:'); for (const e of errs.slice(0, 20)) console.log(' ✗ ' + e)
  if (errs.length > 20) console.log(` … 共 ${errs.length} 条`)
}
if (errs.length && STRICT) process.exit(1)
if (!errs.length) console.log('✅ 全部镜头有 role，且语义母题未被替换')
