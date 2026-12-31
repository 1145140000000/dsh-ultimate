// v3.0.79 配置引导页骨架（手写稿一.1 五类）：Colab / 音源解析 / 动漫源 /
// 短视频解析 / 远程渲染 SSH。只做配置框架：不内置盗版源、不执行用户 JS/规则脚本、
// 凭据不落明文（只存 credentialRef 引用与掩码）。UI 通用模式，不含第三方商标资产。
import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { connect } from 'node:net'
import { dirname, join, resolve } from 'node:path'
import { guardedEgress } from './egress-guard.js'

export const KAZUMI_OFFICIAL_BASE = 'https://raw.githubusercontent.com/Predidit/KazumiRules/main/'
export const KAZUMI_MIRRORS = Object.freeze([
  { id: 'direct', label: '直连', prefix: '' },
  { id: 'gh-proxy', label: 'gh-proxy 镜像', prefix: 'https://gh-proxy.com/' },
  { id: 'ghfast', label: 'ghfast 镜像', prefix: 'https://ghfast.top/' },
  { id: 'gitcode', label: 'GitCode 镜像', prefix: '' },
  { id: 'custom', label: '自定义前缀', prefix: '' },
])
export const KAZUMI_LICENSE_NOTICE = 'KazumiRules 规则仓库为 MIT 许可证（Predidit/KazumiRules）；规则文件版权归其作者，规则指向的第三方站点内容版权归原站。本插件只把规则作声明式数据校验/登记，不执行规则内脚本，不预装任何规则。'
export const SUPPORTED_KAZUMI_API_LEVEL = 5

const SECRET_KEY_RE = /(password|passwd|secret|token|api[_-]?key|private[_-]?key|credential(?!ref))/i
const isObj = v => v && typeof v === 'object' && !Array.isArray(v)
const str = (v, max = 500) => typeof v === 'string' ? v.slice(0, max) : ''

export function maskSecret(value) {
  const s = String(value || '')
  if (!s) return ''
  return s.length <= 4 ? '••••' : `${s.slice(0, 2)}••••${s.slice(-2)}`
}

/** Reject plaintext secrets anywhere in a config payload; only *Ref/mask fields may carry credential info. */
export function assertNoPlaintextSecrets(value, path = 'config') {
  if (Array.isArray(value)) { value.forEach((v, i) => assertNoPlaintextSecrets(v, `${path}[${i}]`)); return }
  if (!isObj(value)) return
  for (const [k, v] of Object.entries(value)) {
    if (SECRET_KEY_RE.test(k) && !/(ref|mask|configured)$/i.test(k) && typeof v === 'string' && v.trim()) {
      throw new Error(`plaintext credential field not allowed: ${path}.${k} (store a credentialRef instead)`)
    }
    assertNoPlaintextSecrets(v, `${path}.${k}`)
  }
}

function httpUrl(v, label) {
  const s = str(v, 2048).trim()
  if (!s) return ''
  let u; try { u = new URL(s) } catch { throw new Error(`${label} must be a valid URL`) }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error(`${label} must use http/https`)
  if (u.username || u.password) throw new Error(`${label} must not embed credentials`)
  return u.toString()
}

export const CONFIG_GUIDE_CATEGORIES = Object.freeze([
  { id: 'colab', title: 'Colab 远程渲染', icon: 'cloud', summary: '前往 Colab 配置远程 GPU 渲染并测试连接' },
  { id: 'audio-source', title: '音源解析', icon: 'music', summary: '网络 / 链接 / 本地文件 / 拖入 JS 配置音源（用户自备，不内置盗版源）' },
  { id: 'anime-source', title: '动漫源解析', icon: 'film', summary: 'Kazumi 官方规则仓库同步、清单勾选安装、本地导入校验' },
  { id: 'short-video', title: '短视频解析', icon: 'scissors', summary: '选择短视频解析脚本（用户自备）' },
  { id: 'remote-ssh', title: '远程渲染 SSH', icon: 'server', summary: 'SSH 主机配置与属性测试（凭据只存引用）' },
])

export function defaultConfigGuide() {
  return {
    schemaVersion: 1,
    colab: {
      configureUrl: 'https://colab.research.google.com/',
      notebookUrl: '', runtime: 'T4', credentialRef: '', credentialMask: '',
      tutorial: [
        '点击「前往配置」打开 Colab，用自己的 Google 账号登录。',
        '新建笔记本，运行时类型选择 GPU（免费层通常为 T4，不保证）。',
        '在本插件的 Colab worker 单元中填入连接令牌（令牌只存引用，不落明文）。',
        '回到本页点「测试连接」，确认运行时与 GPU 可达后再提交渲染。',
      ],
    },
    audioSource: { installMethod: 'network', sourceUrl: '', localFileName: '', scriptSha256: '', enabled: false, note: '音源由用户自备；JS 配置只登记名称与 SHA-256 框架信息，不在本页执行。' },
    animeSource: {
      repoBaseUrl: KAZUMI_OFFICIAL_BASE, mirror: 'direct', customMirrorPrefix: '',
      installedRules: [], licenseNotice: KAZUMI_LICENSE_NOTICE, supportedApiLevel: SUPPORTED_KAZUMI_API_LEVEL,
    },
    shortVideo: { scriptId: '', scriptName: '', scriptSha256: '', enabled: false, note: '解析脚本由用户自备选择；只登记选择结果，不内置解析源。' },
    remoteSsh: { host: '', port: 22, username: '', credentialRef: '', credentialMask: '', renderDir: '', gpuExpected: '' },
  }
}

export function validateConfigGuide(input = {}) {
  assertNoPlaintextSecrets(input)
  const d = defaultConfigGuide()
  const out = structuredClone(d)
  if (isObj(input.colab)) {
    out.colab.configureUrl = httpUrl(input.colab.configureUrl || d.colab.configureUrl, 'colab.configureUrl')
    out.colab.notebookUrl = httpUrl(input.colab.notebookUrl, 'colab.notebookUrl')
    out.colab.runtime = str(input.colab.runtime, 40) || 'T4'
    out.colab.credentialRef = str(input.colab.credentialRef, 200)
    out.colab.credentialMask = str(input.colab.credentialMask, 40)
  }
  if (isObj(input.audioSource)) {
    const m = input.audioSource.installMethod
    if (!['network', 'link', 'local-file', 'drag-js'].includes(m)) throw new Error('audioSource.installMethod invalid')
    out.audioSource.installMethod = m
    out.audioSource.sourceUrl = httpUrl(input.audioSource.sourceUrl, 'audioSource.sourceUrl')
    out.audioSource.localFileName = str(input.audioSource.localFileName, 200).split(/[\\/]/).pop()
    const sha = str(input.audioSource.scriptSha256, 64).toLowerCase()
    if (sha && !/^[a-f0-9]{64}$/.test(sha)) throw new Error('audioSource.scriptSha256 must be SHA-256 hex')
    out.audioSource.scriptSha256 = sha
    out.audioSource.enabled = input.audioSource.enabled === true
  }
  if (isObj(input.animeSource)) {
    let base = httpUrl(input.animeSource.repoBaseUrl || KAZUMI_OFFICIAL_BASE, 'animeSource.repoBaseUrl')
    if (!base.endsWith('/')) base += '/'
    out.animeSource.repoBaseUrl = base
    if (!KAZUMI_MIRRORS.some(m => m.id === input.animeSource.mirror)) throw new Error('animeSource.mirror invalid')
    out.animeSource.mirror = input.animeSource.mirror
    out.animeSource.customMirrorPrefix = httpUrl(input.animeSource.customMirrorPrefix, 'animeSource.customMirrorPrefix')
    const rules = Array.isArray(input.animeSource.installedRules) ? input.animeSource.installedRules : []
    out.animeSource.installedRules = rules.slice(0, 200).map(r => validateKazumiRuleDescriptor(r))
  }
  if (isObj(input.shortVideo)) {
    out.shortVideo.scriptId = str(input.shortVideo.scriptId, 120)
    out.shortVideo.scriptName = str(input.shortVideo.scriptName, 200)
    const sha = str(input.shortVideo.scriptSha256, 64).toLowerCase()
    if (sha && !/^[a-f0-9]{64}$/.test(sha)) throw new Error('shortVideo.scriptSha256 must be SHA-256 hex')
    out.shortVideo.scriptSha256 = sha
    out.shortVideo.enabled = input.shortVideo.enabled === true
  }
  if (isObj(input.remoteSsh)) {
    const host = str(input.remoteSsh.host, 253).trim()
    if (host && !/^[a-zA-Z0-9._-]+$/.test(host)) throw new Error('remoteSsh.host invalid')
    out.remoteSsh.host = host
    const port = Number(input.remoteSsh.port ?? 22)
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('remoteSsh.port invalid')
    out.remoteSsh.port = port
    out.remoteSsh.username = str(input.remoteSsh.username, 80)
    out.remoteSsh.credentialRef = str(input.remoteSsh.credentialRef, 200)
    out.remoteSsh.credentialMask = str(input.remoteSsh.credentialMask, 40)
    out.remoteSsh.renderDir = str(input.remoteSsh.renderDir, 500)
    out.remoteSsh.gpuExpected = str(input.remoteSsh.gpuExpected, 80)
  }
  return out
}

/** Kazumi index.json entry (declarative data only). */
export function validateKazumiIndexEntry(e) {
  if (!isObj(e) || typeof e.name !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(e.name)) throw new Error('kazumi index entry name invalid')
  return {
    name: e.name, version: str(e.version, 40), author: str(e.author, 120),
    lastUpdate: Number.isFinite(Number(e.lastUpdate)) ? Number(e.lastUpdate) : null,
    useNativePlayer: e.useNativePlayer === true, antiCrawlerEnabled: e.antiCrawlerEnabled === true,
  }
}

export function parseKazumiIndex(json) {
  const arr = typeof json === 'string' ? JSON.parse(json) : json
  if (!Array.isArray(arr)) throw new Error('kazumi index.json must be an array')
  return arr.slice(0, 500).map(validateKazumiIndexEntry)
}

/** Single Kazumi rule: declarative fields only; script-bearing fields are dropped, never executed. */
export function validateKazumiRuleDescriptor(r) {
  if (!isObj(r)) throw new Error('kazumi rule must be an object')
  assertNoPlaintextSecrets(r, 'rule')
  const name = str(r.name, 80)
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(name)) throw new Error('kazumi rule name invalid')
  const api = Number(r.api)
  if (!Number.isInteger(api) || api < 1) throw new Error(`kazumi rule ${name}: api level invalid`)
  if (api > SUPPORTED_KAZUMI_API_LEVEL) throw new Error(`kazumi rule ${name}: api ${api} exceeds supported level ${SUPPORTED_KAZUMI_API_LEVEL}`)
  return {
    name, api: String(api), type: str(r.type, 40), version: str(r.version, 40),
    useWebview: r.useWebview === true, useNativePlayer: r.useNativePlayer === true,
    baseURL: httpUrl(r.baseURL, `rule ${name} baseURL`),
    searchURL: str(r.searchURL, 2048),
    source: ['official-repo', 'local-import', 'manual'].includes(r.source) ? r.source : 'local-import',
    enabled: r.enabled !== false,
    declarativeOnly: true,
  }
}

/** Local import: single rule JSON or array; same validation pipeline as repo install. */
export function parseKazumiRuleImport(text) {
  if (typeof text !== 'string' || text.length > 512 * 1024) throw new Error('rule import too large or not text')
  const parsed = JSON.parse(text)
  const arr = Array.isArray(parsed) ? parsed : [parsed]
  if (arr.length > 100) throw new Error('rule import exceeds 100 rules')
  return arr.map(r => validateKazumiRuleDescriptor({ ...r, source: 'local-import' }))
}

export function kazumiIndexUrl(cfg) {
  const mirror = KAZUMI_MIRRORS.find(m => m.id === cfg?.animeSource?.mirror) || KAZUMI_MIRRORS[0]
  const prefix = mirror.id === 'custom' ? (cfg.animeSource.customMirrorPrefix || '') : mirror.prefix
  return `${prefix}${cfg?.animeSource?.repoBaseUrl || KAZUMI_OFFICIAL_BASE}index.json`
}

export function sha256Hex(text) { return createHash('sha256').update(String(text)).digest('hex') }

/** Connection/attribute tests. Default transport is guardedEgress
 *  (permit + DNS pin + per-hop redirect re-authorization, Round 12);
 *  injected fetchFn is a test-only adapter. No credentials sent. */
export async function testConfigGuideConnection(category, cfg, { fetchFn = null, tcpConnect = null, timeoutMs = 8000 } = {}) {
  const started = Date.now()
  const doFetch = fetchFn || (async (url, opts = {}) => {
    const r = await guardedEgress({
      url, purpose: `config-guide:${category}`, authorizationId: `config-guide:${category}`,
      method: opts.method || 'GET', timeoutMs, allowHttp: true,
    })
    if (!r.ok && r.status === undefined) return { ok: false, status: 0, error: r.code, text: async () => '' }
    return { ok: r.ok, status: r.status, text: r.text || (async () => '') }
  })
  if (category === 'colab') {
    const url = cfg.colab.notebookUrl || cfg.colab.configureUrl
    const res = await doFetch(url, { method: 'HEAD', signal: AbortSignal.timeout(timeoutMs) }).catch(e => ({ ok: false, status: 0, error: String(e?.message || e) }))
    return { category, ok: Boolean(res.ok || res.status), status: res.status || 0, url, latencyMs: Date.now() - started, note: '仅验证 Colab 页面可达；GPU 运行时需在 Colab 内启动后由 worker 回报。', error: res.error || null }
  }
  if (category === 'anime-source') {
    const url = kazumiIndexUrl(cfg)
    const res = await doFetch(url, { signal: AbortSignal.timeout(timeoutMs) })
    if (!res.ok) return { category, ok: false, status: res.status, url, latencyMs: Date.now() - started, error: `index.json HTTP ${res.status}` }
    const text = await res.text()
    if (text.length > 2 * 1024 * 1024) throw new Error('index.json too large')
    const entries = parseKazumiIndex(text)
    return { category, ok: true, status: res.status, url, latencyMs: Date.now() - started, ruleCount: entries.length, rules: entries, licenseNotice: KAZUMI_LICENSE_NOTICE }
  }
  if (category === 'remote-ssh') {
    const { host, port, username, credentialRef, renderDir, gpuExpected } = cfg.remoteSsh
    if (!host) return { category, ok: false, error: 'remoteSsh.host not configured', attributes: { host, port, username, credentialConfigured: Boolean(credentialRef), renderDir, gpuExpected } }
    const probe = tcpConnect || ((h, p, ms) => new Promise((resolveP) => {
      const sock = connect({ host: h, port: p })
      const done = (ok, banner = '') => { sock.destroy(); resolveP({ ok, banner }) }
      sock.setTimeout(ms, () => done(false))
      sock.once('connect', () => { /* wait briefly for SSH banner */ setTimeout(() => done(true), 300) })
      sock.once('data', d => done(true, String(d).slice(0, 120).trim()))
      sock.once('error', () => done(false))
    }))
    const r = await probe(host, port, timeoutMs)
    return { category, ok: r.ok, latencyMs: Date.now() - started, attributes: { host, port, username, credentialConfigured: Boolean(credentialRef), renderDir, gpuExpected, sshBanner: r.banner || '' }, note: '仅 TCP/SSH 横幅探测，不发送凭据、不登录。' }
  }
  if (category === 'audio-source' || category === 'short-video') {
    const c = category === 'audio-source' ? cfg.audioSource : cfg.shortVideo
    const configured = category === 'audio-source' ? Boolean(c.sourceUrl || c.localFileName || c.scriptSha256) : Boolean(c.scriptId || c.scriptName)
    return { category, ok: configured, configured, note: '框架登记检查：脚本由用户自备，本页不执行脚本、不内置源。' }
  }
  throw new Error(`unknown config category: ${category}`)
}

export function configGuidePath(dataRoot) { return join(resolve(dataRoot), 'config-guide.json') }

export async function loadConfigGuide(dataRoot) {
  try {
    const raw = await readFile(configGuidePath(dataRoot), 'utf8')
    return validateConfigGuide(JSON.parse(raw))
  } catch { return defaultConfigGuide() }
}

export async function saveConfigGuide(dataRoot, input) {
  const cfg = validateConfigGuide(input)
  const file = configGuidePath(dataRoot)
  await mkdir(dirname(file), { recursive: true })
  const tmp = `${file}.tmp.${process.pid}.${Date.now()}`
  await writeFile(tmp, JSON.stringify(cfg, null, 2), { mode: 0o600 })
  await rename(tmp, file)
  return cfg
}
