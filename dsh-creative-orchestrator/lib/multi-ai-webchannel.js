/**
 * 多 AI 网页通道统一配置、健康探测与混用流水线（Phase 17）
 *
 * 融合用户上传的 `multi-ai-webchannel-20261219.zip`（GPT 9225 / Gemini 9224 / 豆包 9223）：
 * - 统一端口/服务名/域名/代理配置（支持环境变量覆盖，避免改端口改 5 处）
 * - 修复 webbench.sh 只探 /json/version 的误判：改探 /json/list 并校验目标域名
 * - 统一退出码约定（0 成功 / 2 无标签页·无输入框·未登录 / 3 发送失败 / 4 超时 / 5 答复失败）
 * - 登录态守卫（Gemini 未登录立即 exit 2 并给出可操作提示）
 * - 生图额度守卫（GPT 网页生图每天 2 张，失败即停不自动重试）
 */

import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { guardedFetchAdapter } from './egress-guard.js'
// CDP probe default transport (Round 13): loopback-only guarded egress;
// the CDP WebSocket itself remains a separate explicitly-local channel.
const cdpProbeFetch = () => guardedFetchAdapter({ purpose: 'webchannel-cdp-probe', allowPrivateNetwork: true, privateOnlyLoopback: true, allowHttp: true, maxRedirects: 0, timeoutMs: 5000, maxBodyBytes: 4 * 1024 * 1024 })

const execFileAsync = promisify(execFile)

export const WEBCHANNEL_EXIT_CODES = Object.freeze({
  OK: 0,
  NOT_READY_OR_LOGGED_OUT: 2,
  SEND_OR_UPLOAD_FAILED: 3,
  TIMEOUT: 4,
  INVALID_OR_SHORT_REPLY: 5,
  BAD_ARGS: 64,
})

export const GEMINI_LOGIN_GATE_PATTERN = /登录即可关联到 Google 应用|登录即可保存活动记录|Sign in to connect/i

const DEFAULT_CHANNELS = Object.freeze({
  gpt: Object.freeze({
    id: 'gpt',
    label: 'ChatGPT 网页通道',
    service: 'dsh-webchan-gpt.service',
    port: 9225,
    host: 'chatgpt.com',
    entryUrl: 'https://chatgpt.com/',
    profileDirName: 'chrome-gpt',
    editorSelector: 'div.ProseMirror[contenteditable="true"]',
    sendSelectors: Object.freeze(['button[aria-label="发送"]', 'button[aria-label="Send prompt"]']),
    busySelector: 'button[aria-label*="停止"], button[aria-label*="Stop"]',
    dailyImageQuota: 2,
  }),
  gemini: Object.freeze({
    id: 'gemini',
    label: 'Gemini 网页通道',
    service: 'dsh-webchan-gemini.service',
    port: 9224,
    host: 'gemini.google.com',
    entryUrl: 'https://gemini.google.com/app',
    profileDirName: 'chrome-gemini',
    editorSelector: 'div.ql-editor[contenteditable]',
    sendSelectors: Object.freeze(['button[aria-label="发送"]', 'button[aria-label="Send message"]']),
    busySelector: 'button[aria-label*="停止"], button[aria-label*="Stop"], mat-progress-bar',
    answerSelectors: Object.freeze([
      'model-response message-content',
      'model-response .markdown',
      'message-content',
      '.markdown',
      '[class*="model-response-text"]',
    ]),
    dailyImageQuota: 0,
  }),
  doubao: Object.freeze({
    id: 'doubao',
    label: '豆包网页通道',
    service: 'dsh-webchan-doubao.service',
    port: 9223,
    host: 'www.doubao.com',
    entryUrl: 'https://www.doubao.com/',
    profileDirName: 'chrome-doubao',
    editorSelector: 'textarea, [contenteditable="true"]',
    sendSelectors: Object.freeze(['button[aria-label*="发送"]', 'button[type="submit"]']),
    busySelector: 'button[aria-label*="停止"]',
    dailyImageQuota: 0,
  }),
})

function parsePort(val, fallback) {
  const n = Number(val)
  return Number.isInteger(n) && n >= 1 && n <= 65535 ? n : fallback
}

export function resolveWebChannelConfig({ env = process.env, overrides = {} } = {}) {
  const proxy = overrides.proxy ?? env.DSH_WEBCHAN_PROXY ?? 'http://127.0.0.1:7897'
  const channels = {}
  for (const [id, def] of Object.entries(DEFAULT_CHANNELS)) {
    const upper = id.toUpperCase()
    const ov = overrides.channels?.[id] || {}
    const port = parsePort(ov.port ?? env[`DSH_WEBCHAN_${upper}_PORT`], def.port)
    const service = ov.service ?? env[`DSH_WEBCHAN_${upper}_SERVICE`] ?? def.service
    const host = ov.host ?? env[`DSH_WEBCHAN_${upper}_HOST`] ?? def.host
    channels[id] = Object.freeze({
      ...def,
      port,
      service,
      host,
      cdpUrl: `http://127.0.0.1:${port}`,
    })
  }
  return { proxy, channels: Object.freeze(channels) }
}

export function detectGeminiLoginGate(bodyText = '') {
  return GEMINI_LOGIN_GATE_PATTERN.test(String(bodyText || ''))
}

export function evaluateWebChannelImageGuard({
  engine = 'gpt',
  dailyUsed = 0,
  dailyQuota = 2,
  previousFailed = false,
} = {}) {
  if (previousFailed) {
    return {
      allowed: false,
      exitCode: WEBCHANNEL_EXIT_CODES.SEND_OR_UPLOAD_FAILED,
      reason: 'GPT 网页生图失败即停，不自动重试以保护每日额度。',
    }
  }
  if (engine === 'gpt' && dailyUsed >= dailyQuota) {
    return {
      allowed: false,
      exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT,
      reason: `GPT 网页生图今日额度已用尽（${dailyUsed}/${dailyQuota}），请切换 banana 等通用生图通道。`,
    }
  }
  return { allowed: true, exitCode: WEBCHANNEL_EXIT_CODES.OK, remaining: Math.max(0, dailyQuota - dailyUsed) }
}

/**
 * 探测指定通道的 CDP 状态：
 * 通过 /json/list 校验是否存在目标域名 tab，避免把 Antigravity 9222 等其他 Chrome 误判为在线。
 */
export async function probeWebChannelStatus({
  engine,
  config = resolveWebChannelConfig(),
  fetchImpl = null,
  timeoutMs = 1500,
} = {}) {
  if (!fetchImpl) fetchImpl = cdpProbeFetch()
  const ch = config.channels[engine]
  if (!ch) {
    return { ok: false, engine, cdp: false, targetMatched: false, exitCode: WEBCHANNEL_EXIT_CODES.BAD_ARGS, error: `未知通道: ${engine}` }
  }
  try {
    const res = await fetchImpl(`${ch.cdpUrl}/json/list`, { signal: AbortSignal.timeout(timeoutMs) })
    if (!res.ok) {
      return { ok: false, engine, port: ch.port, host: ch.host, cdp: false, targetMatched: false, exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT, error: `HTTP ${res.status}` }
    }
    const tabs = await res.json()
    const matched = Array.isArray(tabs)
      ? tabs.find(t => {
          if (t?.type !== 'page') return false
          try {
            const parsed = new URL(String(t.url || ''))
            const host = parsed.hostname.toLowerCase()
            const target = String(ch.host || '').toLowerCase()
            return host === target || host.endsWith('.' + target)
          } catch {
            return false
          }
        })
      : null
    if (!matched) {
      return {
        ok: false,
        engine,
        port: ch.port,
        host: ch.host,
        cdp: true,
        targetMatched: false,
        exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT,
        error: `端口 ${ch.port} 有 CDP 响应，但未找到匹配 ${ch.host} 的标签页（可能被其他程序占用或未打开入口页）。`,
      }
    }
    return {
      ok: true,
      engine,
      port: ch.port,
      host: ch.host,
      cdp: true,
      targetMatched: true,
      tabUrl: matched.url,
      exitCode: WEBCHANNEL_EXIT_CODES.OK,
    }
  } catch (err) {
    return {
      ok: false,
      engine,
      port: ch.port,
      host: ch.host,
      cdp: false,
      targetMatched: false,
      exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT,
      error: err?.message || 'CDP unreachable',
    }
  }
}

export async function probeAllWebChannels({ config = resolveWebChannelConfig(), fetchImpl = null, timeoutMs = 1500 } = {}) {
  const entries = await Promise.all(
    Object.keys(config.channels).map(async engine => [engine, await probeWebChannelStatus({ engine, config, fetchImpl, timeoutMs })]),
  )
  return Object.fromEntries(entries)
}

export async function ensureWebChannelService({
  engine,
  config = resolveWebChannelConfig(),
  execFileImpl = execFileAsync,
  fetchImpl = null,
  timeoutSec = 40,
} = {}) {
  const ch = config.channels[engine]
  if (!ch) return { ok: false, engine, exitCode: WEBCHANNEL_EXIT_CODES.BAD_ARGS, error: `未知通道: ${engine}` }

  const initial = await probeWebChannelStatus({ engine, config, fetchImpl })
  if (initial.ok) return { ...initial, startedService: false }

  try {
    await execFileImpl('systemctl', ['--user', 'start', ch.service], {
      env: {
        ...process.env,
        XDG_RUNTIME_DIR: process.env.XDG_RUNTIME_DIR || '/run/user/1000',
        DBUS_SESSION_BUS_ADDRESS: process.env.DBUS_SESSION_BUS_ADDRESS || 'unix:path=/run/user/1000/bus',
      },
      timeout: Math.max(5000, timeoutSec * 1000),
    })
  } catch (err) {
    return {
      ok: false,
      engine,
      service: ch.service,
      port: ch.port,
      exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT,
      startedService: false,
      error: `无法启动 ${ch.service}（非 systemd 环境或未配置单元）：${err?.message || 'failed'}`,
    }
  }

  return {
    ok: false,
    engine,
    service: ch.service,
    port: ch.port,
    startedService: true,
    exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT,
    note: `已触发启动 ${ch.service}，请确保在端口 ${ch.port} 对应窗口已完成登录。`,
  }
}

export function buildWebChannelPipelinePlan({
  engines = ['gpt', 'gemini'],
  maxRounds = 2,
  roundDir = 'rounds',
  timeoutSec = 300,
  fallbackEngine = null,
} = {}) {
  const cleanEngines = (Array.isArray(engines) ? engines : ['gpt', 'gemini']).filter(e => e in DEFAULT_CHANNELS)
  const list = cleanEngines.length ? cleanEngines : ['gpt', 'gemini']
  const total = Math.max(1, Math.min(20, Math.round(Number(maxRounds) || 2)))

  const steps = []
  for (let r = 1; r <= total; r++) {
    const engine = list[(r - 1) % list.length]
    const nn = String(r).padStart(2, '0')
    steps.push({
      round: r,
      engine,
      role: r === 1 ? 'draft' : (r % 2 === 0 ? 'review' : 'revise'),
      outputFile: `${roundDir}/${nn}-${engine}.md`,
      timeoutSec,
      fallbackEngine: fallbackEngine && fallbackEngine !== engine && fallbackEngine in DEFAULT_CHANNELS ? fallbackEngine : null,
    })
  }

  return {
    ok: true,
    exitCodes: WEBCHANNEL_EXIT_CODES,
    steps,
    loginGatePolicy: 'Gemini 未登录时直接 exit 2 并提示前往 9224 窗口登录一次，禁止静默失败。',
    imageQuotaPolicy: 'GPT 网页生图每日 2 张，失败即停不自动重试。',
  }
}


/**
 * 极简 CDP WebSocket 客户端（零外部依赖，使用 Node 22+ 原生 WebSocket）
 */
export class CdpClient {
  #ws
  #id = 0
  #pending = new Map()

  static async attach(wsUrl) {
    const client = new CdpClient()
    await client.#open(wsUrl)
    return client
  }

  async #open(wsUrl) {
    // R14: CDP is a delegated capability; loopback only, never remote.
    const parsed = new URL(wsUrl)
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '')
    if (!['ws:', 'wss:'].includes(parsed.protocol) || !(host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host))) {
      throw Object.assign(new Error(`refusing non-loopback CDP WebSocket URL: ${wsUrl}`), { code: 'cdp-non-loopback-refused' })
    }
    this.#ws = new WebSocket(wsUrl)
    await new Promise((resolve, reject) => {
      this.#ws.addEventListener('open', resolve, { once: true })
      this.#ws.addEventListener('error', reject, { once: true })
    })
    this.#ws.addEventListener('message', (ev) => {
      let msg
      try { msg = JSON.parse(ev.data) } catch { return }
      const slot = this.#pending.get(msg.id)
      if (!slot) return
      this.#pending.delete(msg.id)
      clearTimeout(slot.timer)
      if (msg.error) slot.reject(new Error(msg.error.message || 'CDP error'))
      else slot.resolve(msg.result)
    })
    const rejectAll = (reason) => {
      for (const slot of this.#pending.values()) {
        clearTimeout(slot.timer)
        slot.reject(reason)
      }
      this.#pending.clear()
    }
    this.#ws.addEventListener('close', () => rejectAll(new Error('CDP connection closed')))
    this.#ws.addEventListener('error', () => rejectAll(new Error('CDP socket error')))
  }

  send(method, params = {}, timeoutMs = 30000) {
    const id = ++this.#id
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.#pending.has(id)) {
          this.#pending.delete(id)
          reject(new Error(`CDP request timed out: ${method}`))
        }
      }, timeoutMs)
      this.#pending.set(id, { resolve, reject, timer })
      try {
        this.#ws.send(JSON.stringify({ id, method, params }))
      } catch (err) {
        clearTimeout(timer)
        this.#pending.delete(id)
        reject(err)
      }
    })
  }

  async eval(expression, attempts = 3) {
    let lastErr
    for (let i = 0; i < attempts; i++) {
      try {
        const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
        if (res?.exceptionDetails) throw new Error(res.exceptionDetails.text || 'Runtime.evaluate failed')
        return res?.result?.value
      } catch (err) {
        lastErr = err
        await new Promise(r => setTimeout(r, 400))
      }
    }
    throw lastErr
  }

  close() {
    try { this.#ws?.close() } catch {}
    for (const slot of this.#pending.values()) { clearTimeout(slot.timer); slot.reject(new Error('CDP closed')) }
    this.#pending.clear()
  }
}

export function buildChannelStateExpr(channel) {
  const edSel = JSON.stringify(channel.editorSelector)
  const sendSels = JSON.stringify(channel.sendSelectors || [])
  const busySel = JSON.stringify(channel.busySelector || 'button[aria-label*="Stop"]')
  return `(() => {
    const ed = document.querySelector(${edSel});
    let sendBtn = null;
    for (const s of ${sendSels}) { const b = document.querySelector(s); if (b) { sendBtn = b; break; } }
    const body = (document.body?.innerText || '').replace(/\\s+/g, ' ');
    const gate = ${GEMINI_LOGIN_GATE_PATTERN.toString()}.test(body);
    return {
      url: location.href,
      editor: !!ed,
      textLen: ed ? (ed.innerText || ed.value || '').length : 0,
      send: sendBtn ? (sendBtn.disabled ? 'disabled' : 'ready') : 'none',
      gate,
      busy: !!document.querySelector(${busySel}),
      head: body.slice(0, 160),
    };
  })()`
}

/**
 * 写入前先全选清空 composer，防止残留文本拼进新 prompt（chrome-gpt 实测踩坑修复）。
 */
export function buildComposerClearAndInsertExpr(prompt, editorSelector) {
  const edSel = JSON.stringify(editorSelector)
  const textJson = JSON.stringify(String(prompt ?? ''))
  return `(() => {
    const ed = document.querySelector(${edSel});
    if (!ed) return { ok: false, reason: 'no-editor' };
    ed.focus();
    if ('value' in ed && (ed.tagName === 'TEXTAREA' || ed.tagName === 'INPUT')) {
      ed.value = '';
      ed.value = ${textJson};
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      document.execCommand('selectAll', false, null);
      document.execCommand('delete', false, null);
      document.execCommand('insertText', false, ${textJson});
    }
    return { ok: true, length: (ed.innerText || ed.value || '').length };
  })()`
}

export function buildChannelAnswerExpr(channel) {
  const sels = JSON.stringify(channel.answerSelectors || ['[data-message-author-role="assistant"]', '.markdown'])
  return `(() => {
    for (const sel of ${sels}) {
      const nodes = [...document.querySelectorAll(sel)];
      if (!nodes.length) continue;
      const text = (nodes[nodes.length - 1].innerText || '').trim();
      if (text) return { sel, text };
    }
    return { sel: null, text: '' };
  })()`
}

/**
 * 通过 CDP 驱动已登录的网页端通道发送 prompt 并取回答案（严格退出码 0/2/3/4/5）。
 */
export async function askWebChannel({
  engine = 'gpt',
  prompt = '',
  timeoutSec = 300,
  minReplyChars = 2,
  pollMs = 1000,
  config = resolveWebChannelConfig(),
  fetchImpl = null,
  cdpAttachImpl = (wsUrl) => CdpClient.attach(wsUrl),
} = {}) {
  if (!fetchImpl) fetchImpl = cdpProbeFetch()
  const startedAt = Date.now()
  const ch = config.channels[engine]
  if (!ch) return { ok: false, engine, exitCode: WEBCHANNEL_EXIT_CODES.BAD_ARGS, error: `未知通道: ${engine}` }
  if (!String(prompt || '').trim()) {
    return { ok: false, engine, exitCode: WEBCHANNEL_EXIT_CODES.BAD_ARGS, error: 'prompt 不能为空' }
  }

  let tabs
  try {
    const res = await fetchImpl(`${ch.cdpUrl}/json/list`, { signal: AbortSignal.timeout(2000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    tabs = await res.json()
  } catch (err) {
    return { ok: false, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT, error: `CDP ${ch.port} 未就绪: ${err?.message || 'unreachable'}` }
  }

  const tab = Array.isArray(tabs) ? tabs.find(t => t?.type === 'page' && String(t.url || '').includes(ch.host)) : null
  if (!tab || !tab.webSocketDebuggerUrl) {
    return { ok: false, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT, error: `端口 ${ch.port} 未找到匹配 ${ch.host} 的可调试标签页` }
  }

  let client
  try {
    client = await cdpAttachImpl(tab.webSocketDebuggerUrl)
    const state = await client.eval(buildChannelStateExpr(ch))
    if (engine === 'gemini' && state?.gate) {
      return { ok: false, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT, error: `Gemini 未登录，请前往端口 ${ch.port} 对应的 Chrome 窗口手工登录一次。` }
    }
    if (!state?.editor) {
      return { ok: false, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT, error: `未找到输入框 (${ch.editorSelector})` }
    }

    const inserted = await client.eval(buildComposerClearAndInsertExpr(prompt, ch.editorSelector))
    if (!inserted?.ok) {
      return { ok: false, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.SEND_OR_UPLOAD_FAILED, error: '写入输入框失败' }
    }

    const clickExpr = `(() => {
      for (const s of ${JSON.stringify(ch.sendSelectors)}) {
        const b = document.querySelector(s);
        if (b && !b.disabled) { b.click(); return { ok: true, sel: s }; }
      }
      return { ok: false };
    })()`
    const clicked = await client.eval(clickExpr)
    if (!clicked?.ok) {
      return { ok: false, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.SEND_OR_UPLOAD_FAILED, error: '未找到可用的发送按钮' }
    }

    const deadline = startedAt + Math.max(5, Number(timeoutSec) || 300) * 1000
    let stableBusyChecks = 0
    while (Date.now() < deadline) {
      const cur = await client.eval(buildChannelStateExpr(ch))
      if (engine === 'gemini' && cur?.gate) {
        return { ok: false, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT, error: `Gemini 触发登录门禁，请前往端口 ${ch.port} 登录。` }
      }
      if (!cur?.busy) {
        stableBusyChecks++
        if (stableBusyChecks >= 2) break
      } else {
        stableBusyChecks = 0
      }
      if (pollMs > 0) await new Promise(r => setTimeout(r, pollMs))
    }
    if (Date.now() >= deadline) {
      return { ok: false, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.TIMEOUT, elapsedMs: Date.now() - startedAt, error: `等待答复超时（${timeoutSec}s）` }
    }

    const ans = await client.eval(buildChannelAnswerExpr(ch))
    const text = String(ans?.text || '').trim()
    if (text.length < minReplyChars) {
      return { ok: false, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.INVALID_OR_SHORT_REPLY, elapsedMs: Date.now() - startedAt, error: `答复为空或过短（${text.length} 字符）` }
    }

    return { ok: true, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.OK, selector: ans?.sel || null, text, elapsedMs: Date.now() - startedAt }
  } catch (err) {
    return { ok: false, engine, port: ch.port, exitCode: WEBCHANNEL_EXIT_CODES.SEND_OR_UPLOAD_FAILED, elapsedMs: Date.now() - startedAt, error: err?.message || 'CDP ask failed' }
  } finally {
    client?.close()
  }
}
