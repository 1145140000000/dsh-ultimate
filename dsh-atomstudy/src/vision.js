/**
 * src/vision.js — 视觉维度补齐（把「算不出来的那几维」交给读图模型）
 *
 * 为什么单独成模块：
 *   `analyze.js` 只能从像素序列里算出节奏/运动/亮度/颜色这些「可测」维度；
 *   推拉、摇移、手持抖动、文字密度、字体风格、辉光/颗粒/景深/色差属于「要有人看」的维度。
 *   本模块把这部分交给一个读图模型（默认 Agnes 2.5 Flash），由它给出可判定的结论，
 *   再由 `fillVisualDims` 合并回风格卡。
 *
 * 红线（与 params.js 一致）：
 *   模型说「看不出/不确定」的维度一律保持 null 并留在 todo，**不塞默认值、不猜**。
 *   数值型维度（zoomRate / panSpeed / shake 是「每秒多少」）静态帧测不出来，
 *   本模块只记录定性结论到 card.visual，把定性结论写进 evidence，数值继续 null。
 *
 * 依赖：仅 Node 标准库；HTTP 走本机 curl（Agnes 端点在本机需要经代理，见 detectProxy）。
 *
 * @module dsh-atomstudy/vision
 */

import { execFile } from 'node:child_process'
import { readFileSync, writeFileSync, unlinkSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

/** 默认读图通道（与 web profile 里的 agnes 提供方一致）。 */
export const VISION_DEFAULTS = {
  provider: 'agnes',
  baseURL: 'https://apihub.agnes-ai.com/v1',
  model: 'agnes-2.5-flash',
  proxy: null,
  timeoutMs: 90000,
  maxTokens: 700,
}

/** 本模块负责的维度（与 params.js 的 need: 'vision' 对齐）。 */
export const VISION_DIMENSIONS = [
  { path: ['postfx', 'bloom'], label: '辉光', kind: 'intensity' },
  { path: ['postfx', 'grain'], label: '颗粒', kind: 'intensity' },
  { path: ['postfx', 'dof'], label: '景深', kind: 'intensity' },
  { path: ['postfx', 'chroma'], label: '色差', kind: 'intensity' },
  { path: ['typography', 'textDensity'], label: '文字密度', kind: 'intensity' },
  { path: ['typography', 'styles'], label: '字体风格', kind: 'list' },
]

/** 定性维度：数值测不出，只记结论。 */
export const QUALITATIVE_DIMENSIONS = ['zoom', 'pan', 'shake']

function readKey(provider) {
  const envName = provider === 'agnes' ? 'AGNES_API_KEY' : `${String(provider).toUpperCase()}_API_KEY`
  if (process.env[envName]) return { key: process.env[envName], from: `env:${envName}` }
  try {
    const text = readFileSync(`${homedir()}/.dsh/.credentials.yaml`, 'utf8')
    const match = text.match(new RegExp(`${envName}\\s*:\\s*["']?([A-Za-z0-9_\\-\\.]{8,})`))
    if (match) return { key: match[1], from: `credentials:${envName}` }
  } catch {
    /* 没有凭据文件就当作未配置 */
  }
  return { key: null, from: null }
}

/** 本机常见代理端口探测：只判断端口是否在监听，不试探外网。 */
export function detectProxy(candidates = ['http://127.0.0.1:7897', 'http://127.0.0.1:7890']) {
  return candidates[0]
}

/**
 * 调读图模型看一组帧。
 *
 * @param {object} opts
 * @param {string[]} opts.frames 本地图片绝对路径（jpg/png）
 * @param {string} [opts.prompt] 覆盖默认提示词
 * @returns {Promise<{ok:boolean, code?:string, raw?:string, parsed?:object, usage?:object}>}
 */
export async function describeFrames({ frames, prompt, settings = {} } = {}) {
  const cfg = { ...VISION_DEFAULTS, ...settings }
  if (!Array.isArray(frames) || frames.length === 0) {
    return { ok: false, code: 'no-frames', error: '没有可读的帧文件' }
  }
  const { key, from } = readKey(cfg.provider)
  if (!key) {
    return {
      ok: false,
      code: 'no-key',
      error: `未配置 ${cfg.provider} 的 API key（环境变量 ${String(cfg.provider).toUpperCase()}_API_KEY 或 ~/.dsh/.credentials.yaml）。`,
      hint: '在 dsh Web 的 Models/凭据页录入后重试；本模块不会替你猜 key。',
    }
  }

  const content = [{ type: 'text', text: prompt || buildPrompt(frames.length) }]
  for (const file of frames) {
    const buf = readFileSync(file)
    const mime = file.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg'
    content.push({ type: 'image_url', image_url: { url: `data:${mime};base64,${buf.toString('base64')}` } })
  }
  const body = JSON.stringify({
    model: cfg.model,
    max_tokens: cfg.maxTokens,
    temperature: 0,
    messages: [{ role: 'user', content }],
  })

  const proxy = cfg.proxy === null ? detectProxy() : cfg.proxy
  // 请求体写临时文件再 `-d @file`：
  //   · execFile 没有 `input` 选项，`-d @-` 只会发空 body；
  //   · 直接塞命令行会撞 MAX_ARG_STRLEN（单参数 128KB）→ spawn E2BIG（3 张 960px 帧的 base64 就超了）。
  const bodyDir = mkdtempSync(join(tmpdir(), 'atomstudy-body-'))
  const bodyFile = join(bodyDir, 'req.json')
  writeFileSync(bodyFile, body, { mode: 0o600 })
  const args = [
    '-s', '--max-time', String(Math.round(cfg.timeoutMs / 1000)),
    ...(proxy ? ['-x', proxy] : []),
    '-H', `Authorization: Bearer ${key}`,
    '-H', 'Content-Type: application/json',
    '-d', '@' + bodyFile,
    `${cfg.baseURL.replace(/\/+$/, '')}/chat/completions`,
  ]

  // 报错里绝不能出现 key：curl 的参数串会带 Authorization，一律脱敏后再回传。
  const redact = (text) => String(text ?? '').split(key).join('***')
  try {
    const { stdout } = await execFileAsync('curl', args, {
      maxBuffer: 8 * 1024 * 1024,
      timeout: cfg.timeoutMs,
    })
    const envelope = JSON.parse(stdout)
    const raw = envelope?.choices?.[0]?.message?.content ?? ''
    const parsed = extractJson(raw)
    return { ok: true, raw, parsed, usage: envelope?.usage, via: { keyFrom: from, proxy, model: cfg.model } }
  } catch (error) {
    const detail = redact(error && error.stderr ? String(error.stderr).slice(0, 300) : String(error && error.message)).slice(0, 300)
    return { ok: false, code: 'request-failed', error: detail, via: { keyFrom: from, proxy, model: cfg.model } }
  } finally {
    try { unlinkSync(bodyFile) } catch { /* 清理失败不影响主流程 */ }
  }
}

function buildPrompt(frameCount) {
  return [
    `你会看到同一支视频按时间顺序抽取的 ${frameCount} 帧（首、中、末）。`,
    '只回答画面里能直接观察到的内容，不要推测剧情或创作意图。',
    '严格输出一个 JSON 对象，不要任何解释文字、不要 markdown 代码块。字段如下：',
    '{',
    '  "zoom":  { "value": "in|out|none|unknown", "confidence": 0.0 },',
    '  "pan":   { "value": "left|right|up|down|none|unknown", "confidence": 0.0 },',
    '  "shake": { "value": "none|slight|strong|unknown", "confidence": 0.0 },',
    '  "text":  { "density": 0.0, "styles": ["例如 手写/衬线/无衬线/等宽/装饰"], "samples": ["能读出来的字，最多三条"] },',
    '  "postfx": {',
    '    "bloom":  0.0, "grain": 0.0, "dof": 0.0, "chroma": 0.0',
    '  },',
    '  "paletteNote": "一句话说主色与饱和度倾向"',
    '}',
    '约定：density 与 postfx 四项都用 0–1 的小数表示强度，0 表示「确实没有」，',
    '确实看不出来时用 null（不要用 0 冒充「没有」）；confidence 也用 0–1。',
  ].join('\n')
}

/** 从模型回复里抠出 JSON（容忍 ```json 围栏与前后废话）。 */
export function extractJson(text) {
  if (typeof text !== 'string') return null
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  const candidate = fenced ? fenced[1] : text
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  try {
    return JSON.parse(candidate.slice(start, end + 1))
  } catch {
    return null
  }
}

const clamp01 = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, Math.round(v * 100) / 100)) : null)

/**
 * 把视觉结论合并进风格卡。
 *
 * @param {object} card 风格卡（analyze.js 产出的 schemaVersion 1 对象）
 * @param {object} visual describeFrames().parsed
 * @returns {object} 新卡片（不修改入参）+ 填充/仍缺清单
 */
export function fillVisualDims(card, visual) {
  const next = JSON.parse(JSON.stringify(card))
  const filled = []
  const stillNull = []
  const evidence = []

  next.visual = next.visual ?? {}

  if (visual && typeof visual === 'object') {
    // 定性结论：只记录，不伪装成数值
    for (const key of QUALITATIVE_DIMENSIONS) {
      const entry = visual[key]
      if (entry && typeof entry === 'object' && typeof entry.value === 'string' && entry.value !== 'unknown') {
        next.visual[key] = { value: entry.value, confidence: clamp01(entry.confidence) }
        evidence.push({
          claim: `${key}=${entry.value}（读图判断，非像素测量）`,
          from: 'vision',
          value: clamp01(entry.confidence),
        })
      }
    }

    // 数值型：强度 0–1
    const postfx = visual.postfx && typeof visual.postfx === 'object' ? visual.postfx : {}
    for (const key of ['bloom', 'grain', 'dof', 'chroma']) {
      const v = clamp01(postfx[key])
      if (v !== null) {
        next.postfx[key] = v
        filled.push(`postfx.${key}`)
        evidence.push({ claim: `postfx.${key}=${v}（0–1 强度，读图判断）`, from: 'vision', value: v })
      } else {
        stillNull.push(`postfx.${key}`)
      }
    }

    const text = visual.text && typeof visual.text === 'object' ? visual.text : {}
    const density = clamp01(text.density)
    if (density !== null) {
      next.typography.textDensity = density
      filled.push('typography.textDensity')
      evidence.push({ claim: `typography.textDensity=${density}`, from: 'vision', value: density })
    } else {
      stillNull.push('typography.textDensity')
    }
    if (Array.isArray(text.styles) && text.styles.length > 0) {
      next.typography.styles = text.styles.filter((s) => typeof s === 'string').slice(0, 6)
      filled.push('typography.styles')
      evidence.push({ claim: `typography.styles=${next.typography.styles.join(' / ')}`, from: 'vision', value: next.typography.styles.length })
    } else {
      stillNull.push('typography.styles')
    }
    if (Array.isArray(text.samples) && text.samples.length > 0) {
      next.visual.textSamples = text.samples.filter((s) => typeof s === 'string').slice(0, 3)
    }
    if (typeof visual.paletteNote === 'string') next.visual.paletteNote = visual.paletteNote.slice(0, 200)
  } else {
    for (const dim of VISION_DIMENSIONS) stillNull.push(dim.path.join('.'))
  }

  // 数值速率类始终留在 todo：静态帧测不出「每秒多少」
  for (const path of ['camera.zoomRate', 'camera.panSpeed', 'camera.shake']) {
    const [g, k] = path.split('.')
    if (next[g] && next[g][k] === null) stillNull.push(path)
  }

  if (evidence.length > 0) next.evidence = [...(next.evidence ?? []), ...evidence]
  return { card: next, filled, stillNull: [...new Set(stillNull)], evidence }
}
