import { isIP } from 'node:net'
import { guardedFetchAdapter } from './egress-guard.js'

const API_BASE = 'https://api.deepseek.com/v1/tools'
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024
const DEFAULT_TIMEOUT_MS = 30_000

function cleanText(value, max, label) {
  if (typeof value !== 'string') throw new TypeError(`${label} must be a string`)
  const text = value.trim()
  if (!text || text.length > max) throw new TypeError(`${label} must contain 1..${max} characters`)
  return text
}

function isPrivateIPv4(host) {
  const parts = host.split('.').map(Number)
  if (parts.length !== 4 || parts.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return false
  const [a, b] = parts
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224
}

function validateFetchUrl(value) {
  const raw = cleanText(value, 8192, 'url')
  let url
  try { url = new URL(raw) } catch { throw new TypeError('url must be an absolute HTTP(S) URL') }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) throw new TypeError('url must be an HTTP(S) URL without credentials')
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host === 'metadata.google.internal') throw new TypeError('local and metadata hosts are not allowed')
  const ipType = isIP(host)
  if (ipType === 4 && isPrivateIPv4(host)) throw new TypeError('private or reserved IP addresses are not allowed')
  if (ipType === 6 && (host === '::1' || host === '::' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:'))) throw new TypeError('private or reserved IP addresses are not allowed')
  url.hash = ''
  return url.toString()
}

function responseError(data, status) {
  const raw = data?.error?.message || data?.error || data?.message || `HTTP ${status}`
  return String(raw).replace(/Bearer\s+[A-Za-z0-9._~+\/-]+=*/gi, 'Bearer [redacted]').slice(0, 400)
}

export function createDeepSeekWebClient({ fetchImpl = null, secretProvider, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  if (!fetchImpl) fetchImpl = guardedFetchAdapter({ purpose: 'deepseek-web', timeoutMs: 120_000, maxBodyBytes: MAX_RESPONSE_BYTES })
  if (typeof secretProvider !== 'function') throw new TypeError('host secret provider is required')
  const defaultTimeout = Math.max(1000, Math.min(120_000, Number(timeoutMs) || DEFAULT_TIMEOUT_MS))

  async function request(path, body, secretRef, signal, baseUrl = API_BASE) {
    const ref = cleanText(secretRef, 200, 'secretRef')
    const key = await secretProvider(ref)
    if (typeof key !== 'string' || !key.trim()) throw new Error('host secret provider did not return a usable DeepSeek API credential')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new Error('DeepSeek web request timed out')), defaultTimeout)
    const abort = () => controller.abort(signal?.reason)
    if (signal?.aborted) abort()
    else signal?.addEventListener?.('abort', abort, { once: true })
    try {
      const response = await fetchImpl(`${baseUrl}/${path}`, {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
        redirect: 'error',
      })
      const declared = Number(response.headers?.get?.('content-length'))
      if (Number.isFinite(declared) && declared > MAX_RESPONSE_BYTES) throw new Error('DeepSeek response exceeds 2 MiB limit')
      const text = await response.text()
      if (Buffer.byteLength(text) > MAX_RESPONSE_BYTES) throw new Error('DeepSeek response exceeds 2 MiB limit')
      let data
      try { data = JSON.parse(text) } catch { throw new Error(`DeepSeek returned invalid JSON (HTTP ${response.status})`) }
      if (!response.ok) throw new Error(`DeepSeek ${path} failed (${response.status}): ${responseError(data, response.status)}`)
      return data
    } catch (error) {
      if (controller.signal.aborted) throw new Error('DeepSeek web request aborted or timed out')
      throw error
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener?.('abort', abort)
    }
  }

  async function search({ query, count = 5, needContent = false, originalQuestion, secretRef, signal } = {}) {
    const q = cleanText(query, 128, 'query')
    const n = Math.max(1, Math.min(10, Number.isInteger(count) ? count : 5))
    if (originalQuestion !== undefined) cleanText(originalQuestion, 128, 'originalQuestion')
    const data = await request('search', {
      query: q,
      count: n,
      need_content: needContent === true,
      ...(originalQuestion ? { ori_question: originalQuestion } : {}),
    }, secretRef, signal)
    const results = Array.isArray(data.results) ? data.results.slice(0, n).map(item => ({
      title: String(item.title || '').slice(0, 500),
      url: String(item.url || '').slice(0, 8192),
      snippet: String(item.snippet || '').slice(0, 1200),
      summary: String(item.summary || '').slice(0, 5000),
      content: needContent ? String(item.content || '').slice(0, 12000) : undefined,
      siteName: item.site_name || null,
      date: item.date || null,
      authority: Number.isFinite(item.authority) ? item.authority : null,
      relevance: Number.isFinite(item.rerank_score) ? item.rerank_score : null,
    })).filter(item => /^https?:\/\//i.test(item.url)) : []
    return { ok: true, provider: 'deepseek-search', query: q, count: results.length, results, billing: { billableRequest: results.length > 0, note: 'DeepSeek charges successful non-empty Search requests separately from model tokens.' } }
  }

  async function fetchPage({ url, secretRef, signal } = {}) {
    const safeUrl = validateFetchUrl(url)
    const data = await request('fetch', { url: safeUrl }, secretRef, signal)
    return { ok: true, provider: 'deepseek-fetch', url: safeUrl, title: String(data.title || '').slice(0, 500), content: String(data.content || '').slice(0, 80_000), contentLength: String(data.content || '').length, billing: { billableRequest: Boolean(data.content), note: 'DeepSeek charges successful Fetch requests that return page content separately from model tokens.' } }
  }

  async function research({ query, assetType = 'general', secretRef, signal, thinking = true, maxTokens = 3000 } = {}) {
    const target = cleanText(query, 8000, 'query')
    const allowed = new Set(['anime', 'github', 'software', 'product', 'general'])
    if (!allowed.has(assetType)) throw new TypeError('assetType must be anime, github, software, product, or general')
    const instructions = assetType === 'anime'
      ? '优先官方动画官网、制作委员会、发行商、官方 YouTube/Bilibili 频道。查找官方 PV/预告片、角色视觉图、关键视觉图、场景宣传素材；需要角色图/关键视觉时主动进行图片搜索，PV 优先定位官方视频页面。区分官方发布与转载；不要声称已下载。'
      : assetType === 'github'
        ? '优先目标 GitHub 仓库本身。检查 README 图片、docs、screenshots、assets、examples、release 页面和官方 Demo；主动检索仓库中的界面截图与预览图。列出可直接打开的项目截图和 Demo 页面链接；不要编造文件路径。'
        : assetType === 'software'
          ? '优先软件官方网站、文档、官方 Demo、GitHub 仓库和产品截图。'
          : assetType === 'product'
            ? '优先制造商/品牌官网、官方媒体资料、演示视频和产品图片。'
            : '优先原始发布方、官方文档、原始仓库和可核实的演示素材。'
    const prompt = `请为素材侦察任务进行联网研究。
素材类型：${assetType}
目标：${target}
要求：${instructions}
请使用联网搜索；涉及视觉素材时主动进行图片搜索，需要时打开来源链接继续核实。输出中文，按“候选素材、素材类型、标题/描述、来源 URL、来源是否官方、授权状态（未知则写未知）、适用用途、核验说明”组织。只列出实际检索到的来源；找不到就明确说找不到。不要把搜索结果说成已下载文件，也不要把官方发布等同于允许二次使用。`
    const tokens = Math.max(512, Math.min(6000, Number.isInteger(maxTokens) ? maxTokens : 3000))
    const data = await request('chat/completions', {
      model: 'deepseek-flash',
      thinking: { type: thinking === false ? 'disabled' : 'enabled' },
      tools: [{ type: 'deepseek_web_search' }, { type: 'deepseek_read_url' }],
      messages: [{ role: 'user', content: prompt }],
      max_tokens: tokens,
      stream: false,
    }, secretRef, signal, 'https://api.deepseek.com/v1')
    const choice = Array.isArray(data.choices) ? data.choices[0] : null
    const message = choice?.message || {}
    const content = typeof message.content === 'string'
      ? message.content
      : Array.isArray(message.content)
        ? message.content.filter(part => part && (part.type === 'text' || typeof part.text === 'string')).map(part => String(part.text || '')).join('\n')
        : ''
    const citationsRaw = message.citations || message.annotations || choice?.citations || []
    const citations = Array.isArray(citationsRaw) ? citationsRaw.slice(0, 40).map(item => ({
      title: String(item.title || item.url_citation?.title || '').slice(0, 500),
      url: String(item.url || item.url_citation?.url || '').slice(0, 8192),
      citedText: String(item.cited_text || item.url_citation?.content || '').slice(0, 1200),
    })).filter(item => /^https?:\/\//i.test(item.url)) : []
    return {
      ok: true,
      provider: 'deepseek-web-tools',
      model: data.model || 'deepseek-flash',
      assetType,
      answer: content.slice(0, 60_000),
      citations,
      finishReason: choice?.finish_reason || null,
      usage: data.usage || null,
      refusal: message.refusal || null,
      note: 'DeepSeek Web Tools may perform web or image search and multi-step URL reading; this result is research output, not a downloaded media file.',
    }
  }

  async function scout({ subject, assetType = 'general', sourceUrl, count = 5, secretRef, signal } = {}) {
    const target = cleanText(subject, 80, 'subject')
    const allowed = new Set(['anime', 'github', 'software', 'product', 'general'])
    if (!allowed.has(assetType)) throw new TypeError('assetType must be anime, github, software, product, or general')
    const n = Math.max(1, Math.min(5, Number.isInteger(count) ? count : 5))
    const queries = assetType === 'anime'
      ? [`${target} official website key visual character visual`, `${target} official PV trailer promotional video`, `${target} official character artwork site:animeanime.jp OR site:aniplex.co.jp OR site:toho.co.jp`]
      : assetType === 'github'
        ? [`${target} GitHub repository README screenshots`, `${target} GitHub demo screenshots docs assets`, `${target} GitHub releases UI preview`]
        : assetType === 'software'
          ? [`${target} official product website screenshots`, `${target} official demo interface documentation`, `${target} GitHub repository screenshots`]
          : assetType === 'product'
            ? [`${target} official product page images`, `${target} official product demo video`, `${target} manufacturer media press kit`]
            : [`${target} official website images video project screenshots`, `${target} official documentation demo assets`]
    if (sourceUrl) {
      const parsed = validateFetchUrl(sourceUrl)
      queries.unshift(`${target} site:${new URL(parsed).hostname} screenshots assets`)
    }
    const uniqueQueries = [...new Set(queries)].slice(0, 4)
    const batches = await Promise.all(uniqueQueries.map(query => search({ query: query.slice(0, 128), count: n, needContent: false, originalQuestion: target.slice(0, 128), secretRef, signal })))
    const byUrl = new Map()
    for (const batch of batches) for (const result of batch.results) if (!byUrl.has(result.url)) byUrl.set(result.url, { ...result, sourceType: 'web-search', license: 'unknown', usage: 'reference_only', downloaded: false })
    const results = [...byUrl.values()].sort((a, b) => (b.relevance ?? -1) - (a.relevance ?? -1))
    return {
      ok: true,
      provider: 'deepseek-asset-scout',
      subject: target,
      assetType,
      queries: uniqueQueries,
      resultCount: results.length,
      results: results.slice(0, 20),
      limitations: [
        'This endpoint performs web search, not binary image/video download.',
        'The standalone Search API does not currently provide image search; use DeepSeek model Web Tools or a dedicated image-search provider for image-specific discovery.',
        'Search results are references only. License and download permission remain unverified until separately checked.',
      ],
    }
  }

  return Object.freeze({ search, fetchPage, scout, research })
}
