// dsh-svg-motion 装载自检：不重启 dsh web，直接以假 ctx 跑 apply()，验 Config/patch 同形、技能段、工具组、设置桥。
// 用法: node tools/load-test.mjs
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PROFILE = resolve(process.env.DSH_HOME ?? resolve(process.env.HOME, '.dsh'), 'profiles/web')
function parsePatchConfig(source) {
  const result = {}
  let inConfig = false
  for (const line of source.split(/\r?\n/)) {
    if (/^ {6}config:\s*$/.test(line)) { inConfig = true; continue }
    if (!inConfig) continue
    const match = /^ {8}([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/.exec(line)
    if (match) {
      let value = match[2].replace(/\s+#.*$/, '').trim()
      if ((value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))) value = value.slice(1, -1)
      else if (value === 'true') value = true
      else if (value === 'false') value = false
      else if (value === 'null' || value === '~' || value === '') value = value === '' ? '' : null
      else if (/^-?\d+(?:\.\d+)?$/.test(value)) value = Number(value)
      result[match[1]] = value
      continue
    }
    if (/^ {0,7}\S/.test(line) && line.trim()) break
  }
  return result
}
const cfg = parsePatchConfig(readFileSync(resolve(DIR, 'cordis.patch.yml'), 'utf8'))
let mod
try {
  mod = await import(resolve(DIR, 'index.js'))
} catch (error) {
  const message = String(error && error.message ? error.message : error)
  if (message.includes('@deepseek-ai/schemastery')) {
    console.log('[SKIP] host package @deepseek-ai/schemastery unavailable; source-level checks still run in outer selfcheck.')
    process.exit(0)
  }
  throw error
}

let pass = 0
let fail = 0
const ok = (cond, label, extra = '') => {
  if (cond) { pass++; console.log('  ✅ ' + label + (extra ? ' — ' + extra : '')) }
  else { fail++; console.log('  ❌ ' + label + (extra ? ' — ' + extra : '')) }
}

function makeSettings(initial) {
  return {
    writable: true,
    _rev: 7,
    _value: { ...initial },
    describe(options) {
      void options
      return [{ ns: 'dsh-svg-motion', value: { ...this._value }, revision: this._rev }]
    },
    async mutate(ns, ops, expectedRevision) {
      if (expectedRevision !== undefined && expectedRevision !== this._rev) throw new Error('revision conflict')
      if (ns !== 'dsh-svg-motion') throw new Error('unknown ns')
      for (const op of ops) this._value[op.path[0]] = op.value
      this._rev += 1
    },
  }
}

function boot(config, settings) {
  const seen = { tools: [], sections: [], routes: [], effects: 0 }
  const ctx = {
    effect(fn) { seen.effects++; const d = fn(); return typeof d === 'function' ? d : () => {} },
    systemPrompt: { section(s) { seen.sections.push(s); return () => {} } },
    tools: { register(t) { seen.tools.push(t); return () => {} } },
    inject(deps, cb) {
      cb({
        effect: ctx.effect,
        webServer: { register(r) { seen.routes.push(r); return () => {} } },
        connection: { fetch: { register(route) { (seen.fetchRoutes ||= []).push(route); return () => {} } } },
        settings,
      })
    },
  }
  mod.apply(ctx, config)
  return seen
}

const fakeReq = (body, { method = 'POST', remote = '127.0.0.1' } = {}) => ({
  method,
  socket: { remoteAddress: remote },
  async *[Symbol.asyncIterator]() { if (body !== undefined) yield Buffer.from(JSON.stringify(body)) },
})
const call = async (route, body, opts = {}) => {
  // 路由契约是 Web Fetch：{ path, methods, fetch(request) => Response }
  const hasBody = body !== undefined
  const init = {
    method: opts.method || 'POST',
    headers: { 'content-type': 'application/json' },
  }
  const method = (init.method || 'POST').toUpperCase()
  if (hasBody && method !== 'GET' && method !== 'HEAD') init.body = typeof body === 'string' ? body : JSON.stringify(body)
  const req = new Request('http://localhost' + route.path, init)
  const res = await route.fetch(req)
  let parsed = null
  try { parsed = await res.json() } catch { parsed = null }
  return { status: res.status, body: parsed }
}

// ── 0. Config 与 cordis.patch.yml 同形 ─────────────────────────────────────
console.log('\n[0] Config × cordis.patch.yml')
const dictKeys = Object.keys(mod.Config?.dict ?? {}).sort()
const cfgKeys = Object.keys(cfg).sort()
ok(dictKeys.length === cfgKeys.length, `Config.dict 字段数 = ${cfgKeys.length}（与 schema 同数）`, String(dictKeys.length))
ok(JSON.stringify(dictKeys) === JSON.stringify(cfgKeys), 'patch 配置与 schema 完全同形',
  '缺=' + JSON.stringify(dictKeys.filter((k) => !cfgKeys.includes(k))) + ' 多=' + JSON.stringify(cfgKeys.filter((k) => !dictKeys.includes(k))))
const std = mod.Config['~standard']
const bad = std.validate({ ...cfg, aestheticThreshold: 200 })
ok(bad.issues !== undefined && bad.issues.length > 0, '越界值被抓（aestheticThreshold=200）', bad.issues?.[0]?.message ?? '')
const good = std.validate(cfg)
ok(good.issues === undefined, 'patch 配置自身校验通过')

// ── 1. 全开装载 ────────────────────────────────────────────────────────────
console.log('\n[1] 全开装载')
const s = makeSettings(cfg)
const seen = boot(cfg, s)
ok(seen.tools.length === 13, '注册 13 个工具', seen.tools.map((t) => t.name).join(', '))
ok(seen.sections.length === 2, '注入 2 个技能段')
const dsec = seen.sections[1]
ok(dsec && dsec.name === 'svg-motion:distill' && dsec.order === 9600, '蒸馏段 name/order', dsec ? dsec.name + '@' + dsec.order : '(无)')
const sec = seen.sections[0]
ok(sec && sec.name === 'svg-motion:skill', '技能段 name', sec && sec.name)
ok(sec && sec.order === 9500, '技能段 order=9500', String(sec && sec.order))
ok(sec && typeof sec.text === 'string' && sec.text.length >= 11000, '技能正文长度', sec ? sec.text.length + ' chars' : '(无)')
ok(sec && sec.text.includes('svg-motion-aesthetic-workflow'), '技能正文含 frontmatter name')
const fetchRoutes = seen.fetchRoutes || []
ok(fetchRoutes.length === 3, '挂 3 条设置路由', fetchRoutes.map((r) => r.path).join(' '))

// ── 2. 工具契约 ────────────────────────────────────────────────────────────
console.log('\n[2] 工具契约')
for (const t of seen.tools) {
  const keys = Object.keys(t.parameters && t.parameters.properties ? t.parameters.properties : {})
  const bad = !t.name || !t.description || typeof t.execute !== 'function'
  console.log('  ' + (bad ? '❌' : '✅') + ' ' + t.name + ' · 参数[' + keys.join(',') + '] · ' + t.description.length + ' 字')
  if (bad) fail++; else pass++
}

// ── 3. 工具真调 ────────────────────────────────────────────────────────────
console.log('\n[3] 逐个执行')
const samples = {
  svg_motion_profile: [{}],
  svg_motion_art_direction: [{ task: '制作一张可爱二次元角色插画', mediaType: 'illustration', assetDescription: '已有角色设定' }],
  svg_motion_style: [{ action: 'apply', id: 'cyber-glitch', rhythmId: 'beat-120' }],
  svg_motion_brief: [{ topic: '向量空间', mood: '克制、好奇' }],
  svg_motion_storyboard: [{ topic: '词向量', shot_count: 4 }],
  svg_motion_transition: [{ preset: 'C' }],
  svg_motion_prompts: [{ kind: 'image', subject: '素材板' }],
  svg_motion_score: [{ scores: { 概念: 4, 焦点: 5, 构图: 4, 留白: 4, 色彩: 4, 排版: 4, 材质: 3, 动效: 4, 节奏: 4, 信息准确: 5, 可读性: 4, 性能: 4, 风格一致性: 4, 交付完整性: 4 } }],
  svg_motion_task: [{ goal: '30 秒科普短片' }],
}
for (const t of seen.tools) {
  const argSets = samples[t.name] || [{}]
  try {
    const out = await t.execute(argSets[0])
    const text = typeof out === 'string' ? out : JSON.stringify(out)
    const good = typeof text === 'string' && text.length > 40
    console.log('  ' + (good ? '✅' : '❌') + ' ' + t.name + ' → ' + text.slice(0, 100).replace(/\n/g, ' ⏎ ') + ' …')
    if (good) pass++; else fail++
  } catch (error) {
    fail++
    console.log('  ❌ ' + t.name + ' 抛错: ' + error.message)
  }
}

// ── 3b. 风格预设库 ──────────────────────────────────────────────────────────
console.log('\n[3b] 风格预设库')
const styleTool = seen.tools.find((t) => t.name === 'svg_motion_style')
if (!styleTool) {
  fail++
  console.log('  ❌ 缺少 svg_motion_style')
} else {
  const list = await styleTool.execute({ action: 'list' })
  ok(Array.isArray(list.styles) && list.styles.length === 20, '列出 20 套风格', String(list.styles?.length))
  ok(Array.isArray(list.rhythms) && list.rhythms.length === 4, '列出 4 套节奏', String(list.rhythms?.length))
  const applied = await styleTool.execute({ action: 'apply', id: 'flat-science', rhythmId: 'beat-120' })
  ok(typeof applied.injection === 'string' && applied.injection.includes('扁平插画科普'), 'apply 注入块含风格名')
  ok(applied.palette && applied.palette.accent === '#FFCF5C', 'apply 返回风格强调色', String(applied.palette?.accent))
  const matched = await styleTool.execute({ action: 'match', query: '国风 山水' })
  ok(matched.matched?.[0]?.id === 'ink-landscape', 'match 命中 ink-landscape', JSON.stringify(matched.matched?.[0]?.id))
  const miss = await styleTool.execute({ action: 'match', query: 'zzz-不存在' })
  ok(miss.fallback === 'editorial-natural', 'match 无命中回退默认风格', String(miss.fallback))
  const brief = await seen.tools.find((t) => t.name === 'svg_motion_brief').execute({ topic: '四季', styleId: 'flat-science' })
  ok(brief.palette?.accent === '#FFCF5C', 'brief 采纳风格色板', String(brief.palette?.accent))
}
const artDirectionTool = seen.tools.find((t) => t.name === 'svg_motion_art_direction')
if (!artDirectionTool) {
  fail++
  console.log('  ❌ 缺少 svg_motion_art_direction')
} else {
  const art = await artDirectionTool.execute({ task: '可爱二次元角色插画', mediaType: 'illustration', assetDescription: '角色设定图已提供' })
  ok(art.visualFamily?.id === 'anime-illustration', '艺术指导识别二次元角色插画', art.visualFamily?.id)
  ok(art.checkpoints?.some((x) => x.id === 'art-direction:06-first-preview' && x.status === 'blocked'), '首轮预览前保持阻塞', '没有伪造视觉验收证据')
  ok(art.toolchain?.some((x) => x.tool === 'svg_motion_brief'), '艺术指导输出后续工具链', 'brief')
}

// ── 4. 设置桥 ──────────────────────────────────────────────────────────────
console.log('\n[4] 设置桥')
const rDescribe = (seen.fetchRoutes || []).find((r) => r.path.endsWith('/describe'))
const rMutate = (seen.fetchRoutes || []).find((r) => r.path.endsWith('/mutate'))
const d1 = await call(rDescribe, {})
ok(d1.status === 200 && d1.body.ok === true, 'describe 200/ok', 'revision=' + (d1.body.value && d1.body.value.revision))
ok(d1.body.value && Object.keys(d1.body.value.value || {}).length === cfgKeys.length, `describe 透出 ${cfgKeys.length} 字段`, String(Object.keys(d1.body.value?.value || {}).length))

const m1 = await call(rMutate, { ops: [{ op: 'set', path: ['enableExperimental'], value: true }], revision: 7 })
ok(m1.status === 200 && m1.body.ok === true, 'mutate 合法写入', 'revision→' + (m1.body.value && m1.body.value.revision))
ok(s._value.enableExperimental === true, '写入落到 settings 服务')

const m2 = await call(rMutate, { ops: [{ op: 'set', path: ['nope'], value: 1 }], revision: 8 })
ok(m2.body.ok === false && m2.body.code === 'unknown-field', '拒未知字段', m2.body.code)
const m3 = await call(rMutate, { ops: [{ op: 'unset', path: ['enableSkill'] }], revision: 8 })
ok(m3.body.ok === false && m3.body.code === 'unsupported-op', '拒 unset 操作', m3.body.code)
const m4 = await call(rMutate, { ops: [{ op: 'set', path: ['a', 'b'], value: 1 }], revision: 8 })
ok(m4.body.ok === false && m4.body.code === 'unknown-field', '拒多段路径', m4.body.code)
const m5 = await call(rMutate, { ops: [{ op: 'set', path: ['enableSkill'], value: false }], revision: 1 })
ok(m5.body.ok === false && m5.body.code === 'settings-rejected', '陈旧 revision 被拒', m5.body.message)
const m6 = await call(rMutate, { ops: 'x' })
ok(m6.body.ok === false && m6.body.code === 'malformed', '拒畸形 body', m6.body.code)
ok(Array.isArray(rDescribe.methods) && rDescribe.methods.includes('POST'), '路由声明只收 POST', JSON.stringify(rDescribe.methods))
const g2 = await call(rDescribe, {}, { method: 'GET' })
ok(g2.status === 405, 'GET → 405', String(g2.status))
const g3 = await call(rDescribe, undefined)
ok(g3.status === 400, '空 body → 400', String(g3.status))

// ── 5. 全关装载 ────────────────────────────────────────────────────────────
console.log('\n[5] 全关（技能 + 工具全 off）')
const offCfg = { ...cfg, enableSkill: false, enableDistill: false, enableWorkflowTools: false }
const seenOff = boot(offCfg, makeSettings(offCfg))
ok(seenOff.tools.length === 0, '工具数 = 0')
ok(seenOff.sections.length === 0, '技能段 = 0')
ok((seenOff.fetchRoutes || []).length === 3, '设置桥仍在（关功能不影响配置页）', String((seenOff.fetchRoutes || []).length))

console.log('\n──────── 结果: ' + pass + ' pass / ' + fail + ' fail ────────')
process.exit(fail === 0 ? 0 : 1)
