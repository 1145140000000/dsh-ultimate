/**
 * GitHub hot-updater for DSH Ultimate.
 *
 * Flow: check GitHub release/tag -> download release archive (or source tarball)
 * -> verify SHA-256 when GitHub provides an asset digest or expectedSha256 is
 * supplied -> extract & validate package -> backup installed package -> atomically
 * sync files -> ask DSH's HMR service to reconcile/reload the profile plugin.
 *
 * No token is persisted. A token may be passed explicitly or via
 * DSH_ULTIMATE_GITHUB_TOKEN / GITHUB_TOKEN / GH_TOKEN.
 */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { cp, lstat, mkdir, mkdtemp, readdir, readFile, readlink, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { Readable } from 'node:stream'
import { transitionInstall, verifySignedUpdateManifest } from './supply-chain-integrity.js'
import { verifyTreeAgainstManifestFiles } from './execution-integrity.js'
import { guardedFetchAdapter } from './egress-guard.js'
import { sanitizeNumber } from './core/spec-engine.js'

export const DEFAULT_REPO = '1145140000000/dsh-filmworks'
export const PACKAGE_SUBDIR = 'dsh-creative-orchestrator'
export const MAX_ARCHIVE_BYTES = 256 * 1024 * 1024
const API_VERSION = '2022-11-28'
const PRESERVE = new Set(['node_modules', '.git'])
export const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000
export const MAX_CACHE_ENTRIES = 64
const API_CACHE = new Map()

function setBoundedCache(key, value) {
  if (typeof key !== 'string' || !key) return
  if (API_CACHE.has(key)) API_CACHE.delete(key)
  API_CACHE.set(key, value)
  while (API_CACHE.size > MAX_CACHE_ENTRIES) {
    const oldest = API_CACHE.keys().next().value
    API_CACHE.delete(oldest)
  }
}

export function clearGithubUpdaterCache() {
  API_CACHE.clear()
}

function formatRateLimitReset(resetHeader) {
  const sec = Number(resetHeader)
  if (!Number.isFinite(sec) || sec <= 0) return '约 1 小时内'
  const date = new Date(sec * 1000)
  if (Number.isNaN(date.getTime())) return '约 1 小时内'
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function isRateLimitResponse(response) {
  if (!response) return false
  if (response.status === 429) return true
  if (response.status === 403) {
    const rem = response.headers?.get?.('x-ratelimit-remaining')
    if (rem === '0') return true
    return true
  }
  return false
}

function buildRateLimitError(response, url) {
  const resetAt = formatRateLimitReset(response?.headers?.get?.('x-ratelimit-reset'))
  const err = new Error(`GitHub API 触发限流（HTTP ${response?.status || 403}），预计 ${resetAt} 重置。建议配置可选环境变量 GITHUB_TOKEN（或 GH_TOKEN）提升额度，或稍后/切换网络出口再试。`)
  err.code = 'GITHUB_RATE_LIMITED'
  err.status = response?.status || 403
  err.resetAt = resetAt
  err.url = url
  return err
}

function unwrapCdata(text) {
  return String(text || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1')
}

function decodeXmlEntities(text) {
  return unwrapCdata(text)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

export function parseReleasesAtom(xmlText, repo, { allowPrerelease = false } = {}) {
  const xml = String(xmlText || '')
  const entries = xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || []
  const candidates = []
  for (const entry of entries) {
    const linkMatch = /<link[^>]+href=["']([^"']+)["'][^>]*>/i.exec(entry)
    const htmlUrl = linkMatch ? decodeXmlEntities(linkMatch[1]) : null
    const idMatch = /<id>([\s\S]*?)<\/id>/i.exec(entry)
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(entry)
    const updatedMatch = /<(?:updated|published)>([\s\S]*?)<\/(?:updated|published)>/i.exec(entry)
    const contentMatch = /<content[^>]*>([\s\S]*?)<\/content>/i.exec(entry)
    let tag = ''
    if (htmlUrl) {
      const m = /\/releases\/tag\/([^/?#]+)/i.exec(htmlUrl)
      if (m) tag = decodeURIComponent(m[1])
    }
    if (!tag && idMatch) {
      const rawId = decodeXmlEntities(idMatch[1]).trim()
      const parts = rawId.split('/')
      tag = parts[parts.length - 1] || ''
    }
    if (!tag && titleMatch) tag = decodeXmlEntities(titleMatch[1]).trim()
    const version = normalizeTagVersion(tag)
    if (!tag || !version) continue
    const pre = isPrerelease(version)
    if (!allowPrerelease && pre) continue
    const name = titleMatch ? decodeXmlEntities(titleMatch[1]).trim() : tag
    const publishedAt = updatedMatch ? decodeXmlEntities(updatedMatch[1]).trim() : null
    const body = contentMatch
      ? decodeXmlEntities(contentMatch[1]).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 4000)
      : ''
    candidates.push(normalizeRelease({
      tag_name: tag,
      name,
      html_url: htmlUrl || `https://github.com/${repo}/releases/tag/${encodeURIComponent(tag)}`,
      published_at: publishedAt,
      prerelease: pre,
      draft: false,
      body,
      source: 'atom-fallback',
      assets: [],
      tarball_url: `https://codeload.github.com/${repo}/tar.gz/refs/tags/${encodeURIComponent(tag)}`,
      zipball_url: `https://codeload.github.com/${repo}/zip/refs/tags/${encodeURIComponent(tag)}`,
    }, repo))
  }
  const semverCandidates = candidates.filter(item => parseSemver(item.version))
  semverCandidates.sort((a, b) => compareVersions(b.version, a.version) || 0)
  return semverCandidates[0] || candidates[0] || null
}

export function normalizeRepo(repo) {
  const value = String(repo || DEFAULT_REPO).trim()
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)) {
    throw new Error(`invalid GitHub repository: ${value} (expected owner/name)`)
  }
  return value
}

export function normalizeTagVersion(tag) {
  return String(tag || '').trim().replace(/^v/i, '')
}

export function parseSemver(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(String(version || '').trim())
  if (!match) return null
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), prerelease: match[4] || null }
}

function parseAeBuild(prerelease) {
  if (typeof prerelease !== 'string') return null
  const match = /^ae(\d+)$/i.exec(prerelease.trim())
  return match ? Number(match[1]) : null
}

export function compareVersions(a, b) {
  const left = parseSemver(a)
  const right = parseSemver(b)
  if (!left || !right) return null
  for (const key of ['major', 'minor', 'patch']) {
    if (left[key] !== right[key]) return left[key] > right[key] ? 1 : -1
  }
  const leftAe = parseAeBuild(left.prerelease)
  const rightAe = parseAeBuild(right.prerelease)
  if (leftAe !== null && rightAe !== null) {
    if (leftAe === rightAe) return 0
    return leftAe > rightAe ? 1 : -1
  }
  if (leftAe !== null) return 1
  if (rightAe !== null) return -1
  if (left.prerelease === right.prerelease) return 0
  if (left.prerelease === null) return 1
  if (right.prerelease === null) return -1
  return left.prerelease > right.prerelease ? 1 : -1
}

export function isPrerelease(version) {
  const parsed = parseSemver(version)
  if (!parsed?.prerelease) return false
  return parseAeBuild(parsed.prerelease) === null
}

export function pickUpdateAsset(assets = []) {
  const list = Array.isArray(assets) ? assets : []
  const archives = list.filter(asset => asset && typeof asset.name === 'string' && /\.(?:tar\.gz|tgz|zip)$/i.test(asset.name) && !/sum/i.test(asset.name))
  const score = asset => {
    let value = 0
    if (/\.tar\.gz$/i.test(asset.name)) value += 30
    else if (/\.tgz$/i.test(asset.name)) value += 20
    else if (/\.zip$/i.test(asset.name)) value += 10
    if (/dsh[-_]ultimate/i.test(asset.name)) value += 5
    return value
  }
  archives.sort((a, b) => score(b) - score(a) || String(a.name).localeCompare(String(b.name)))
  const chosen = archives[0] || null
  if (!chosen) return null
  return {
    name: chosen.name,
    size: Number(chosen.size) || 0,
    url: chosen.browser_download_url || chosen.url || null,
    apiUrl: chosen.url || null,
    digest: chosen.digest || null,
    format: /\.zip$/i.test(chosen.name) ? 'zip' : 'tar.gz',
  }
}

export function parseChecksums(text) {
  const map = {}
  for (const line of String(text || '').split(/\r?\n/)) {
    const match = /^([a-fA-F0-9]{64})\s+\*?(.+?)\s*$/.exec(line.trim())
    if (match) map[match[2].replace(/^\.\//, '')] = match[1].toLowerCase()
  }
  return map
}

export function assertSafeArchiveEntry(entry) {
  const raw = String(entry || '')
  if (!raw || raw.includes('\0')) throw new Error(`unsafe archive entry: ${JSON.stringify(raw)}`)
  const normalized = raw.replace(/\\/g, '/')
  if (normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized)) throw new Error(`absolute archive entry rejected: ${raw}`)
  if (normalized.split('/').includes('..')) throw new Error(`path traversal archive entry rejected: ${raw}`)
  return normalized
}

export function redactSecrets(text, token = '') {
  let out = String(text ?? '')
  if (token) {
    out = out.split(String(token)).join('[REDACTED]')
  }
  return out
    .replace(/Authorization\s*:\s*Bearer\s+[^\s,;]+/gi, 'Authorization: Bearer [REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._\-]{12,}/g, 'Bearer [REDACTED]')
    .replace(/(gh[pousr]_[A-Za-z0-9_]{16,}|github_pat_[A-Za-z0-9_]{16,})/g, '[REDACTED]')
    .replace(/([?&](?:access_token|token)=)[^&#\s]+/gi, '$1[REDACTED]')
}

export function apiHeaders(token, accept = 'application/vnd.github+json') {
  const headers = {
    accept,
    'user-agent': 'dsh-ultimate-updater',
    'x-github-api-version': API_VERSION,
  }
  if (token) headers.authorization = `Bearer ${token}`
  return headers
}

export function acceptForDownloadUrl(url) {
  try {
    const parsed = new URL(String(url || ''))
    const host = parsed.hostname.toLowerCase()
    const path = parsed.pathname
    if (host === 'api.github.com') {
      if (path.includes('/tarball/') || path.includes('/zipball/') || /\/(tarball|zipball)$/.test(path)) {
        return 'application/vnd.github+json'
      }
      if (path.includes('/releases/assets/')) {
        return 'application/octet-stream'
      }
    }
  } catch {}
  return '*/*'
}

function resolveToken(options = {}) {
  return options.token || process.env.DSH_ULTIMATE_GITHUB_TOKEN || process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''
}

const UPDATER_PROXY_HOSTS = new Set([
  'api.github.com',
  'github.com',
  'codeload.github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
])

const UPDATER_PROXY_ENV_KEYS = [
  'https_proxy',
  'HTTPS_PROXY',
  'all_proxy',
  'ALL_PROXY',
]

function hasUpdaterProxy(env) {
  return UPDATER_PROXY_ENV_KEYS.some((key) => {
    return typeof env?.[key] === 'string' && env[key].trim().length > 0
  })
}

function isUpdaterNetworkFailure(error) {
  const code = String(error?.code || '')
  if (
    code === 'EPROTO' ||
    code === 'ECONNRESET' ||
    code === 'ECONNREFUSED' ||
    code === 'ETIMEDOUT' ||
    code === 'ENOTFOUND' ||
    code === 'EAI_AGAIN' ||
    code.startsWith('UND_ERR_')
  ) {
    return true
  }

  return /^egress refused:/i.test(String(error?.message || ''))
}

function isProxyFallbackRequestAllowed(url, init) {
  let parsed
  try {
    parsed = new URL(String(url))
  } catch {
    return false
  }

  if (parsed.protocol !== 'https:') return false
  if (!UPDATER_PROXY_HOSTS.has(parsed.hostname.toLowerCase())) return false

  const method = String(init?.method || 'GET').toUpperCase()
  return method === 'GET'
}

async function readProxyFallbackBody(response, maxBodyBytes) {
  const limit = Number.isFinite(maxBodyBytes) && maxBodyBytes > 0
    ? maxBodyBytes
    : MAX_ARCHIVE_BYTES

  const contentLength = Number(response.headers?.get?.('content-length'))
  if (Number.isFinite(contentLength) && contentLength > limit) {
    throw Object.assign(
      new Error('Updater proxy fallback response exceeds the configured body limit'),
      { code: 'UPDATER_PROXY_BODY_TOO_LARGE' },
    )
  }

  const chunks = []
  let total = 0

  function appendChunk(chunk) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buffer.length

    if (total > limit) {
      throw Object.assign(
        new Error('Updater proxy fallback response exceeds the configured body limit'),
        { code: 'UPDATER_PROXY_BODY_TOO_LARGE' },
      )
    }

    chunks.push(buffer)
  }

  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader()
    try {
      while (true) {
        const item = await reader.read()
        if (item.done) break
        appendChunk(item.value)
      }
    } catch (error) {
      try { await reader.cancel(error) } catch {}
      throw error
    } finally {
      try { reader.releaseLock() } catch {}
    }
  } else if (
    response.body &&
    typeof response.body[Symbol.asyncIterator] === 'function'
  ) {
    for await (const chunk of response.body) appendChunk(chunk)
  } else if (typeof response.arrayBuffer === 'function') {
    appendChunk(Buffer.from(await response.arrayBuffer()))
  }

  return Buffer.concat(chunks, total)
}

async function normalizeProxyFallbackResponse(response, maxBodyBytes) {
  const body = await readProxyFallbackBody(response, maxBodyBytes)
  const headers = response.headers

  return {
    status: response.status,
    ok: response.ok,
    headers: {
      get(name) {
        return headers?.get?.(name) ?? null
      },
    },
    // Deliberately null: Buffer is async-iterable over numbers, which is
    // not a safe chunk stream for the updater's binary download path.
    body: null,
    async arrayBuffer() {
      return body.buffer.slice(
        body.byteOffset,
        body.byteOffset + body.byteLength,
      )
    },
    async text() {
      return body.toString('utf8')
    },
    async json() {
      return JSON.parse(body.toString('utf8'))
    },
  }
}

export function createProxyAwareUpdaterFetch(options = {}) {
  const guardedFetchImpl = options.guardedFetchImpl ||
    guardedFetchAdapter({
      purpose: 'github-updater',
      timeoutMs: 300000,
      maxBodyBytes: options.maxBodyBytes || MAX_ARCHIVE_BYTES,
    })

  const proxyFallbackFetch = options.proxyFallbackFetch ||
    globalThis.fetch?.bind(globalThis)

  const env = options.env === undefined ? process.env : options.env
  const maxBodyBytes = options.maxBodyBytes || MAX_ARCHIVE_BYTES

  return async function proxyAwareUpdaterFetch(url, init = {}) {
    try {
      return await guardedFetchImpl(url, init)
    } catch (guardedError) {
      if (
        !isUpdaterNetworkFailure(guardedError) ||
        !hasUpdaterProxy(env) ||
        !isProxyFallbackRequestAllowed(url, init) ||
        typeof proxyFallbackFetch !== 'function'
      ) {
        throw guardedError
      }

      try {
        const response = await proxyFallbackFetch(url, init)
        return await normalizeProxyFallbackResponse(response, maxBodyBytes)
      } catch (fallbackError) {
        const guardedCode = guardedError?.code || 'UNKNOWN'
        const fallbackMessage = String(
          fallbackError?.message || fallbackError,
        )
        const combined = new Error(
          'Guarded updater transport failed (' + guardedCode + '): ' +
          String(guardedError?.message || guardedError) +
          '; proxy fallback failed: ' + fallbackMessage,
        )

        // Prefer the fallback's code because it describes the final
        // attempted transport; otherwise retain the guarded failure code.
        combined.code = fallbackError?.code || guardedError?.code || null
        combined.cause = fallbackError
        throw combined
      }
    }
  }
}

function resolveFetch(options = {}) {
  // Preserve the existing explicit injection contract: custom fetchImpl
  // bypasses both guarded transport construction and proxy fallback.
  if (options.fetchImpl) return options.fetchImpl

  return createProxyAwareUpdaterFetch({
    guardedFetchImpl: options.guardedFetchImpl,
    proxyFallbackFetch: options.proxyFallbackFetch,
    env: options.env,
    maxBodyBytes: MAX_ARCHIVE_BYTES,
  })
}

async function githubJson(url, options = {}) {
  const fetchImpl = resolveFetch(options)
  const token = resolveToken(options)
  const cacheTtlMs = Number.isFinite(Number(options.cacheTtlMs)) ? Math.max(0, Number(options.cacheTtlMs)) : DEFAULT_CACHE_TTL_MS
  const cacheKey = `${url}|auth:${token ? '1' : '0'}`
  const useCache = !options.noCache && cacheTtlMs > 0
  const now = typeof options.now === 'function' ? options.now() : Date.now()
  const cached = useCache ? API_CACHE.get(cacheKey) : null
  if (cached && cached.expiresAt > now) {
    return { status: cached.status, data: cached.data, fromCache: true, cacheHit: 'ttl' }
  }
  const headers = apiHeaders(token)
  if (useCache && cached?.etag) {
    headers['if-none-match'] = cached.etag
  }
  const response = await fetchImpl(url, {
    headers,
    redirect: 'follow',
    signal: AbortSignal.timeout(options.timeoutMs || 30000),
  })
  if (response.status === 304 && cached) {
    cached.expiresAt = now + cacheTtlMs
    API_CACHE.set(cacheKey, cached)
    return { status: 304, data: cached.data, fromCache: true, cacheHit: 'etag-304' }
  }
  if (response.status === 404) return { status: 404, data: null }
  if (isRateLimitResponse(response)) {
    throw buildRateLimitError(response, url)
  }
  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`GitHub API 请求失败（HTTP ${response.status}）${body ? '：' + redactSecrets(body.slice(0, 180), token) : ''}`)
  }
  const data = await response.json()
  if (useCache) {
    setBoundedCache(cacheKey, {
      status: response.status,
      data,
      etag: response.headers?.get?.('etag') || null,
      expiresAt: now + cacheTtlMs,
    })
  }
  return { status: response.status, data, fromCache: false }
}

async function fetchReleasesAtomFallback(repo, options = {}) {
  const fetchImpl = resolveFetch(options)
  const atomUrl = `https://github.com/${repo}/releases.atom`
  const response = await fetchImpl(atomUrl, {
    headers: { accept: 'application/atom+xml,application/xml;q=0.9,*/*;q=0.8', 'user-agent': 'dsh-ultimate-updater' },
    redirect: 'follow',
    signal: AbortSignal.timeout(options.timeoutMs || 20000),
  })
  if (!response.ok) return null
  const xml = await response.text()
  return parseReleasesAtom(xml, repo, { allowPrerelease: Boolean(options.allowPrerelease) })
}

async function fetchLatestRedirectFallback(repo, options = {}) {
  const fetchImpl = resolveFetch(options)
  const latestUrl = `https://github.com/${repo}/releases/latest`
  const response = await fetchImpl(latestUrl, {
    headers: { 'user-agent': 'dsh-ultimate-updater' },
    redirect: 'manual',
    signal: AbortSignal.timeout(options.timeoutMs || 20000),
  })
  const loc = response.headers?.get?.('location') || ''
  const match = /\/releases\/tag\/([^/?#]+)/i.exec(loc)
  if (!match) return null
  const tag = decodeURIComponent(match[1])
  const version = normalizeTagVersion(tag)
  if (!version) return null
  return normalizeRelease({
    tag_name: tag,
    name: tag,
    html_url: `https://github.com/${repo}/releases/tag/${encodeURIComponent(tag)}`,
    published_at: null,
    prerelease: isPrerelease(version),
    draft: false,
    body: '',
    source: 'redirect-fallback',
    assets: [],
    tarball_url: `https://codeload.github.com/${repo}/tar.gz/refs/tags/${encodeURIComponent(tag)}`,
    zipball_url: `https://codeload.github.com/${repo}/zip/refs/tags/${encodeURIComponent(tag)}`,
  }, repo)
}

function normalizeRelease(release, repo) {
  const tag = release.tag_name || release.name || ''
  const version = normalizeTagVersion(tag)
  const aeBuild = parseAeBuild(parseSemver(version)?.prerelease) !== null
  const base = `https://github.com/${repo}/releases`
  return {
    source: release.asset_upload_url || release.html_url === base ? 'release' : (release.source || 'release'),
    tag,
    version,
    name: release.name || tag,
    htmlUrl: release.html_url || `${base}/tag/${encodeURIComponent(tag)}`,
    publishedAt: release.published_at || null,
    prerelease: aeBuild ? false : Boolean(release.prerelease),
    draft: Boolean(release.draft),
    body: release.body || '',
    assets: (release.assets || []).map(asset => ({
      name: asset.name,
      size: Number(asset.size) || 0,
      url: asset.url || null,
      browser_download_url: asset.browser_download_url || null,
      digest: asset.digest || null,
    })),
    tarballUrl: release.tarball_url || null,
    zipballUrl: release.zipball_url || null,
  }
}

async function resolveLatestRelease(repo, options = {}) {
  const allowPrerelease = Boolean(options.allowPrerelease)
  let latestError = null
  let rateLimited = false
  try {
    const latest = await githubJson(`https://api.github.com/repos/${repo}/releases/latest`, options)
    if (latest.status !== 404 && latest.data) {
      const rel = normalizeRelease(latest.data, repo)
      if (latest.fromCache) rel.cacheHit = latest.cacheHit || 'cache'
      return rel
    }
  } catch (error) {
    latestError = error
    if (error?.code === 'GITHUB_RATE_LIMITED') rateLimited = true
  }
  if (!rateLimited) {
    try {
      const listed = await githubJson(`https://api.github.com/repos/${repo}/releases?per_page=10`, options)
      if (listed.data && Array.isArray(listed.data)) {
        const candidates = listed.data
          .filter(item => {
            if (!item || item.draft) return false
            if (allowPrerelease) return true
            const ver = normalizeTagVersion(item.tag_name || item.name || '')
            if (parseAeBuild(parseSemver(ver)?.prerelease) !== null) return true
            return !item.prerelease && !isPrerelease(ver)
          })
          .map(item => normalizeRelease(item, repo))
        const semverCandidates = candidates.filter(item => parseSemver(item.version))
        semverCandidates.sort((a, b) => compareVersions(b.version, a.version) || 0)
        if (semverCandidates[0]) return semverCandidates[0]
        if (candidates[0]) return candidates[0]
      }
    } catch (error) {
      latestError = error
      if (error?.code === 'GITHUB_RATE_LIMITED') rateLimited = true
    }
  }
  if (!rateLimited) {
    try {
      const tags = await githubJson(`https://api.github.com/repos/${repo}/tags?per_page=20`, options)
      if (tags.data && Array.isArray(tags.data)) {
        const candidates = tags.data
          .map(item => ({ tag: item.name, version: normalizeTagVersion(item.name) }))
          .filter(item => parseSemver(item.version) && (allowPrerelease || !isPrerelease(item.version)))
        candidates.sort((a, b) => compareVersions(b.version, a.version) || 0)
        if (candidates[0]) {
          const tag = candidates[0].tag
          return normalizeRelease({
            tag_name: tag,
            name: tag,
            html_url: `https://github.com/${repo}/tree/${encodeURIComponent(tag)}`,
            source: 'tag',
            assets: [],
            tarball_url: `https://api.github.com/repos/${repo}/tarball/${encodeURIComponent(tag)}`,
            zipball_url: `https://api.github.com/repos/${repo}/zipball/${encodeURIComponent(tag)}`,
          }, repo)
        }
      }
    } catch (error) {
      latestError = latestError || error
      if (error?.code === 'GITHUB_RATE_LIMITED') rateLimited = true
    }
  }
  if (rateLimited) {
    try {
      const atomRel = await fetchReleasesAtomFallback(repo, options)
      if (atomRel) {
        atomRel.source = 'atom-fallback'
        atomRel.notice = 'GitHub REST API 触发限流，已自动回退至免限流 releases.atom 获取最新版本信息。'
        return atomRel
      }
    } catch {}
    try {
      const redirRel = await fetchLatestRedirectFallback(repo, options)
      if (redirRel) {
        redirRel.source = 'redirect-fallback'
        redirRel.notice = 'GitHub REST API 触发限流，已通过 /releases/latest 重定向获取最新版本信息。'
        return redirRel
      }
    } catch {}
  }
  if (latestError) throw latestError
  return null
}

export async function checkForUpdate(options = {}) {
  const repo = normalizeRepo(options.repo)
  const currentVersion = String(options.currentVersion || '').trim()
  let release = null
  try {
    release = await resolveLatestRelease(repo, options)
  } catch (error) {
    if (error?.code === 'GITHUB_RATE_LIMITED') {
      return {
        ok: false,
        repo,
        currentVersion,
        updateAvailable: false,
        rateLimited: true,
        resetAt: error.resetAt || null,
        error: redactSecrets(error?.message || error, resolveToken(options)),
        hint: '可在环境变量中设置可选 GITHUB_TOKEN（或 GH_TOKEN）以提高 GitHub API 配额，或稍后重试。',
      }
    }
    const code = error?.code || null
    const message = redactSecrets(error?.message || error, resolveToken(options))
    let hint = 'Check GitHub connectivity, repository access, and updater network configuration, then retry.'

    if (code === 'ERR_INVALID_IP_ADDRESS') {
      hint = 'Check the updater pinned-DNS lookup and egress configuration, then retry.'
    } else if (/\bHTTP\s+5\d\d\b/i.test(String(message || ''))) {
      hint = 'GitHub returned a server error; retry later and verify GitHub API availability.'
    } else if (/\bHTTP\s+4\d\d\b/i.test(String(message || ''))) {
      hint = 'Verify the repository name, repository visibility, and GitHub API access.'
    }

    return {
      ok: false,
      repo,
      currentVersion,
      updateAvailable: false,
      error: message,
      code,
      hint,
    }
  }
  if (!release) {
    return {
      ok: false,
      repo,
      currentVersion,
      updateAvailable: false,
      error: 'no GitHub release or semver tag found',
      hint: 'Create a GitHub Release or push a tag such as v3.0.0 first.',
    }
  }
  const cmp = compareVersions(release.version, currentVersion)
  const updateAvailable = cmp !== null ? cmp > 0 : Boolean(release.version && release.version !== currentVersion)
  const asset = pickUpdateAsset(release.assets)
  const checksumsAsset = (release.assets || []).find(item => /^SHA256SUMS(?:\.txt)?$/i.test(item.name || '')) || null
  return {
    ok: true,
    repo,
    currentVersion,
    latestVersion: release.version,
    updateAvailable,
    ...(release.source === 'atom-fallback' || release.source === 'redirect-fallback' ? { sourceKind: release.source, rateLimitFallback: true } : { sourceKind: release.source || 'release' }),
    ...(release.cacheHit ? { cacheHit: release.cacheHit } : {}),
    ...(release.notice ? { notice: release.notice } : {}),
    release: {
      tag: release.tag,
      version: release.version,
      name: release.name,
      htmlUrl: release.htmlUrl,
      publishedAt: release.publishedAt,
      prerelease: release.prerelease,
      body: options.includeNotes === false ? undefined : String(release.body || '').slice(0, 4000),
      assets: release.assets,
    },
    source: {
      kind: asset ? 'release-asset' : 'source-archive',
      asset: asset || null,
      format: asset ? asset.format : 'tar.gz',
      url: asset?.url || release.tarballUrl || release.zipballUrl || null,
      checksumsAsset: checksumsAsset ? { name: checksumsAsset.name, url: checksumsAsset.browser_download_url || checksumsAsset.url } : null,
    },
  }
}

function hashPath(filePath) {
  const hash = createHash('sha256')
  hash.update(readFileSync(filePath))
  return hash.digest('hex')
}

const MAX_CHECKSUM_BYTES = 1024 * 1024
const UPDATE_REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308])

async function fetchHttpsWithCheckedRedirects(url, { headers, timeoutMs, fetchImpl, maxRedirects = 5 }) {
  let current = String(url || '')
  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (!/^https:\/\//i.test(current)) throw new Error('update download URL must use HTTPS')
    const reqHeaders = { ...headers }
    try {
      if (new URL(current).hostname.toLowerCase() !== 'api.github.com') {
        delete reqHeaders.authorization
        delete reqHeaders.Authorization
      }
    } catch {}
    const response = await fetchImpl(current, {
      headers: reqHeaders,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (UPDATE_REDIRECT_STATUSES.has(response.status)) {
      const loc = response.headers?.get?.('location')
      if (!loc) throw new Error(`redirect HTTP ${response.status} missing Location header`)
      if (hop === maxRedirects) throw new Error(`too many redirects (>${maxRedirects})`)
      current = new URL(loc, current).toString()
      continue
    }
    return { response, finalUrl: current }
  }
  throw new Error('too many redirects')
}

export async function downloadToFile(url, destination, options = {}) {
  if (!/^https:\/\//i.test(String(url || ''))) throw new Error('update download URL must use HTTPS')
  const fetchImpl = resolveFetch(options)
  const rawMax = Number(options.maxBytes)
  const maxBytes = (Number.isFinite(rawMax) && rawMax > 0) ? Math.min(MAX_ARCHIVE_BYTES, Math.trunc(rawMax)) : MAX_ARCHIVE_BYTES
  const timeoutMs = (Number.isFinite(Number(options.timeoutMs)) && Number(options.timeoutMs) > 0) ? Math.min(300000, Math.trunc(Number(options.timeoutMs))) : 120000
  const { response, finalUrl } = await fetchHttpsWithCheckedRedirects(url, {
    headers: apiHeaders(resolveToken(options), acceptForDownloadUrl(url)),
    timeoutMs,
    fetchImpl,
  })
  if (!response.ok) throw new Error(`download failed: HTTP ${response.status} for ${finalUrl}`)
  const declared = Number(response.headers?.get?.('content-length') || 0)
  if (declared > maxBytes) throw new Error(`archive too large: ${declared} bytes > ${maxBytes}`)
  await mkdir(dirname(destination), { recursive: true })
  const hash = createHash('sha256')
  let total = 0
  const chunks = []
  if (response.body && typeof response.body[Symbol.asyncIterator] === 'function') {
    for await (const value of response.body) {
      const chunk = Buffer.isBuffer(value) ? value : Buffer.from(value)
      total += chunk.length
      if (total > maxBytes) throw new Error(`archive too large: exceeded ${maxBytes} bytes`)
      hash.update(chunk)
      chunks.push(chunk)
    }
  } else if (response.body && typeof response.body.getReader === 'function') {
    for await (const value of Readable.fromWeb(response.body)) {
      const chunk = Buffer.isBuffer(value) ? value : Buffer.from(value)
      total += chunk.length
      if (total > maxBytes) throw new Error(`archive too large: exceeded ${maxBytes} bytes`)
      hash.update(chunk)
      chunks.push(chunk)
    }
  } else {
    const buffer = Buffer.from(await response.arrayBuffer())
    total = buffer.length
    if (total > maxBytes) throw new Error(`archive too large: exceeded ${maxBytes} bytes`)
    hash.update(buffer)
    chunks.push(buffer)
  }
  await writeFile(destination, Buffer.concat(chunks))
  return { bytes: total, sha256: hash.digest('hex'), path: destination }
}

async function fetchText(url, options = {}) {
  if (!/^https:\/\//i.test(String(url || ''))) throw new Error('checksum URL must use HTTPS')
  const fetchImpl = resolveFetch(options)
  const timeoutMs = (Number.isFinite(Number(options.timeoutMs)) && Number(options.timeoutMs) > 0) ? Math.min(60000, Math.trunc(Number(options.timeoutMs))) : 30000
  const { response } = await fetchHttpsWithCheckedRedirects(url, {
    headers: apiHeaders(resolveToken(options), acceptForDownloadUrl(url)),
    timeoutMs,
    fetchImpl,
  })
  if (!response.ok) throw new Error(`checksum download failed: HTTP ${response.status}`)
  const declared = Number(response.headers?.get?.('content-length') || 0)
  if (declared > MAX_CHECKSUM_BYTES) throw new Error(`checksum file too large: ${declared} bytes > ${MAX_CHECKSUM_BYTES}`)
  const text = await response.text()
  if (Buffer.byteLength(text, 'utf8') > MAX_CHECKSUM_BYTES) throw new Error(`checksum file too large: exceeded ${MAX_CHECKSUM_BYTES} bytes`)
  return text
}

function listArchiveEntries(archivePath, format) {
  if (format === 'zip') {
    return execFileSync('unzip', ['-Z1', archivePath], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split(/\r?\n/).filter(Boolean)
  }
  try {
    return execFileSync('tar', ['-tzf', archivePath], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split(/\r?\n/).filter(Boolean)
  } catch (error) {
    if (error?.code === 'ENOENT') throw new Error('tar command not found; install tar to apply updates')
    throw new Error(`failed to inspect archive: ${error?.message || error}`)
  }
}

export async function extractArchive(archivePath, format, destination) {
  const entries = listArchiveEntries(archivePath, format)
  if (!entries.length) throw new Error('archive is empty')
  for (const entry of entries) assertSafeArchiveEntry(entry)
  await mkdir(destination, { recursive: true })
  if (format === 'zip') {
    const zipVerbose = execFileSync('unzip', ['-Z', archivePath], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    for (const line of zipVerbose.split(/\r?\n/)) {
      if (/^l/.test(line)) {
        throw new Error(`symlink archive entry rejected in zip: ${line.slice(0, 120)}`)
      }
    }
  } else {
    const verbose = execFileSync('tar', ['-tvzf', archivePath], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    for (const line of verbose.split(/\r?\n/)) {
      if (!line) continue
      const kind = line[0]
      if (kind === 'b' || kind === 'c' || kind === 'p' || kind === 's') {
        throw new Error(`special device/FIFO archive entry rejected: ${line.slice(0, 120)}`)
      }
      if (kind !== 'l' && kind !== 'h') continue
      const arrowIdx = line.indexOf(' -> ')
      if (arrowIdx !== -1) {
        const target = line.slice(arrowIdx + 4).trim()
        assertSafeArchiveEntry(target)
      }
      const linkIdx = line.indexOf(' link to ')
      if (linkIdx !== -1) {
        const target = line.slice(linkIdx + 9).trim()
        assertSafeArchiveEntry(target)
      }
    }
  }
  try {
    if (format === 'zip') {
      execFileSync('unzip', ['-qq', '-o', archivePath, '-d', destination], { stdio: 'pipe' })
    } else {
      execFileSync('tar', ['-xzf', archivePath, '-C', destination, '--no-same-owner', '--no-same-permissions'], { stdio: 'pipe' })
    }
  } catch (error) {
    if (error?.code === 'ENOENT') throw new Error(`${format === 'zip' ? 'unzip' : 'tar'} command not found; install it to apply updates`)
    throw new Error(`archive extraction failed: ${error?.stderr?.toString?.() || error?.message || error}`)
  }
  return entries
}

export function findPackageRoot(rootDir, subdir = PACKAGE_SUBDIR) {
  const direct = [join(rootDir, subdir), rootDir]
  for (const candidate of direct) {
    if (existsSync(join(candidate, 'package.json'))) return candidate
  }
  const queue = [{ dir: rootDir, depth: 0 }]
  const seen = new Set()
  while (queue.length) {
    const { dir, depth } = queue.shift()
    if (depth > 3 || seen.has(dir)) continue
    seen.add(dir)
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === 'node_modules' || entry.name === '.git') continue
      const child = join(dir, entry.name)
      if (existsSync(join(child, subdir, 'package.json'))) return join(child, subdir)
      if (existsSync(join(child, 'package.json')) && entry.name === subdir) return child
      queue.push({ dir: child, depth: depth + 1 })
    }
  }
  return null
}

export async function readPackageVersion(dir) {
  try {
    const pkg = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
    return { name: pkg.name || null, version: pkg.version || null, license: pkg.license || null }
  } catch {
    return null
  }
}

async function copyEntryWithoutFollowingSymlinks(src, dst) {
  const info = await lstat(src)

  if (info.isSymbolicLink()) {
    const target = await readlink(src)
    await symlink(target, dst)
    return
  }

  await cp(src, dst, {
    recursive: true,
    force: true,
    dereference: false,
    verbatimSymlinks: true,
  })
}

/**
 * Move an entry, falling back to copy-and-remove only across filesystems.
 *
 * renameImpl is intentionally injectable so tests can reproduce EXDEV
 * deterministically without requiring multiple mounted filesystems.
 * Production callers should omit it.
 */
async function moveEntry(src, dst, renameImpl = rename) {
  try {
    await renameImpl(src, dst)
    return
  } catch (error) {
    if (error?.code !== 'EXDEV') throw error
  }

  try {
    await copyEntryWithoutFollowingSymlinks(src, dst)
  } catch (error) {
    // A failed copy must not consume the original source.
    // Remove any partially created destination on a best-effort basis.
    await rm(dst, { recursive: true, force: true }).catch(() => {})
    throw error
  }

  try {
    await rm(src, { recursive: true, force: true })
  } catch (error) {
    // The copy completed, but source removal failed. Do not leave a
    // duplicate destination that could make rollback state ambiguous.
    await rm(dst, { recursive: true, force: true }).catch(() => {})
    throw error
  }
}

const SIBLING_TRASH_FALLBACK_CODES = new Set([
  'EACCES',
  'EPERM',
  'EROFS',
])

async function createReplacementTrash(destDir) {
  const parentDir = dirname(destDir)

  // A filesystem root has no distinct parent in which to stage entries.
  if (resolve(parentDir) === resolve(destDir)) {
    const error = new Error(
      `Cannot replace filesystem root directory: ${destDir}`,
    )
    error.code = 'EINVAL'
    throw error
  }

  try {
    return await mkdtemp(
      join(parentDir, '.dsh-ultimate-update-old-'),
    )
  } catch (error) {
    if (!SIBLING_TRASH_FALLBACK_CODES.has(error?.code)) {
      throw error
    }

    // A temporary directory on another filesystem is acceptable here:
    // moveEntry handles EXDEV in both directions.
    return await mkdtemp(
      join(tmpdir(), 'dsh-ultimate-update-old-'),
    )
  }
}

export async function replaceDirectoryContents(srcDir, destDir, options = {}) {
  const preserve = new Set(options.preserve || PRESERVE)
  const renameImpl = options.renameImpl || rename

  await mkdir(destDir, { recursive: true })

  const oldEntries = await readdir(destDir)
  const trash = await createReplacementTrash(destDir)

  const movedOld = []
  const copiedNew = []

  try {
    // Move old entries out first. Preserved entries remain untouched.
    for (const name of oldEntries) {
      if (preserve.has(name)) continue

      await moveEntry(
        join(destDir, name),
        join(trash, name),
        renameImpl,
      )

      movedOld.push(name)
    }

    // Copy new entries only after the old entries have been moved out.
    const newEntries = await readdir(srcDir)

    for (const name of newEntries) {
      if (preserve.has(name) && existsSync(join(destDir, name))) {
        continue
      }

      // Record before copying so a partially copied entry is cleaned up
      // if cp() fails.
      copiedNew.push(name)

      await cp(
        join(srcDir, name),
        join(destDir, name),
        {
          recursive: true,
          force: true,
        },
      )
    }

    await rm(trash, { recursive: true, force: true })
  } catch (error) {
    // Remove all newly copied entries, including partially copied ones.
    for (const name of copiedNew) {
      await rm(
        join(destDir, name),
        { recursive: true, force: true },
      ).catch(() => {})
    }

    // Restore old entries. This path also handles EXDEV.
    for (const name of movedOld) {
      await moveEntry(
        join(trash, name),
        join(destDir, name),
        renameImpl,
      ).catch(() => {})
    }

    throw error
  } finally {
    // Covers both successful completion and failure, including failed
    // rollback attempts. Cleanup is best-effort to preserve the original
    // operation error.
    await rm(trash, { recursive: true, force: true }).catch(() => {})
  }
}

async function backupPackage(packageRoot, backupsRoot, fromVersion) {
  await mkdir(backupsRoot, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const destination = join(backupsRoot, `${stamp}-${String(fromVersion || 'unknown').replace(/[^0-9A-Za-z._-]/g, '_')}`)
  await mkdir(destination, { recursive: true })
  for (const entry of await readdir(packageRoot, { withFileTypes: true })) {
    if (PRESERVE.has(entry.name)) continue
    await cp(join(packageRoot, entry.name), join(destination, entry.name), { recursive: true, force: true })
  }
  const backups = await listBackups(backupsRoot)
  for (const stale of backups.slice(5)) {
    await rm(stale.dir, { recursive: true, force: true }).catch(() => {})
  }
  return destination
}

export async function listBackups(backupsRoot) {
  if (!existsSync(backupsRoot)) return []
  const entries = await readdir(backupsRoot, { withFileTypes: true }).catch(() => [])
  return entries
    .filter(entry => entry.isDirectory())
    .map(entry => ({ name: entry.name, dir: join(backupsRoot, entry.name), created: statSync(join(backupsRoot, entry.name)).mtimeMs }))
    .sort((a, b) => b.created - a.created)
    .map(item => ({ name: item.name, dir: item.dir, createdAt: new Date(item.created).toISOString() }))
}

function resolveHmrService(ctx) {
  if (!ctx) return null
  const candidates = []
  try { candidates.push(ctx.get?.('hmr')) } catch {}
  try { candidates.push(ctx.root?.get?.('hmr')) } catch {}
  try { candidates.push(ctx.hmr) } catch {}
  return candidates.find(service => service && typeof service.runReload === 'function' && typeof service.reconcileProfile === 'function') || null
}

export async function performHotReload(ctx) {
  const hmr = resolveHmrService(ctx)
  if (!hmr) {
    return {
      status: 'restart-required',
      hotReloaded: false,
      reason: 'DSH HMR service unavailable; restart DSH web to load the updated plugin',
    }
  }
  try {
    const result = await hmr.runReload(() => hmr.reconcileProfile([]))
    const pending = Array.isArray(result?.pending) ? result.pending : []
    const restartReason = result?.restartReason || null
    const hotReloaded = !restartReason && pending.length === 0
    return {
      status: hotReloaded ? 'hot-reloaded' : 'restart-required',
      hotReloaded,
      ...(restartReason ? { restartReason } : {}),
      pending,
      warnings: result?.warnings || [],
    }
  } catch (error) {
    return {
      status: 'restart-required',
      hotReloaded: false,
      reason: String(error?.message || error),
    }
  }
}

export function createGithubUpdater({ dataRoot, packageRoot, ctx, repo = DEFAULT_REPO, currentVersion = null, preserve = null } = {}) {
  if (!dataRoot) throw new Error('createGithubUpdater requires dataRoot')
  if (!packageRoot) throw new Error('createGithubUpdater requires packageRoot')
  const stateDir = join(dataRoot, 'updater')
  const stagingRoot = join(stateDir, 'staging')
  const backupsRoot = join(stateDir, 'backups')
  const stateFile = join(stateDir, 'state.json')

  const getVersion = async () => {
    if (currentVersion) return String(currentVersion)
    const info = await readPackageVersion(packageRoot)
    return info?.version || '0.0.0'
  }

  const readState = async () => {
    try { return JSON.parse(await readFile(stateFile, 'utf8')) } catch { return { lastCheck: null, lastUpdate: null, lastReload: null, history: [] } }
  }
  const writeState = async (state) => {
    await mkdir(stateDir, { recursive: true })
    await writeFile(stateFile, JSON.stringify(state, null, 2))
  }
  const updateState = async (mutator) => {
    const state = await readState()
    mutator(state)
    await writeState(state)
    return state
  }

  const hotReload = () => performHotReload(ctx)

  const scheduleReload = (done) => {
    const delayMs = 300
    const timer = setTimeout(async () => {
      const reload = await hotReload()
      try {
        await updateState(state => {
          state.lastReload = { ...reload, at: new Date().toISOString() }
        })
      } catch {}
      try { done?.(reload) } catch {}
    }, delayMs)
    timer.unref?.()
    return { scheduled: true, delayMs }
  }

  const status = async () => {
    const version = await getVersion()
    const pkg = await readPackageVersion(packageRoot)
    const state = await readState()
    const backups = await listBackups(backupsRoot)
    const lastCheck = state.lastCheck || null
    return {
      ok: true,
      repo,
      currentVersion: version,
      latestVersion: lastCheck?.latestVersion || null,
      updateAvailable: Boolean(lastCheck?.updateAvailable),
      lastError: lastCheck?.error || null,
      packageName: pkg?.name || null,
      packageRoot,
      stateDir,
      backupsDir: backupsRoot,
      hmrAvailable: Boolean(resolveHmrService(ctx)),
      lastCheck,
      lastUpdate: state.lastUpdate || null,
      lastReload: state.lastReload || null,
      backups: backups.map(item => ({ name: item.name, dir: item.dir, createdAt: item.createdAt })),
      tokenConfigured: Boolean(resolveToken({})),
      security: { tokenPersisted: false, backupExcluded: ['node_modules', '.git'] },
    }
  }

  const check = async (options = {}) => {
    const result = await checkForUpdate({
      repo: options.repo || repo,
      currentVersion: await getVersion(),
      allowPrerelease: options.allowPrerelease,
      includeNotes: options.includeNotes,
      token: options.token,
      timeoutMs: options.timeoutMs,
      fetchImpl: options.fetchImpl,
    })
    await updateState(state => {
      state.lastCheck = {
        at: new Date().toISOString(),
        ok: Boolean(result.ok),
        repo: result.repo,
        currentVersion: result.currentVersion,
        latestVersion: result.latestVersion || null,
        updateAvailable: Boolean(result.updateAvailable),
        ...(result.sourceKind ? { sourceKind: result.sourceKind } : {}),
        ...(result.rateLimitFallback ? { rateLimitFallback: true } : {}),
        ...((result.error || !result.ok) ? { error: result.error || 'update check failed' } : {}),
      }
    }).catch(() => {})
    return result
  }

  const apply = async (options = {}) => {
    const fromVersion = await getVersion()
    const targetRepo = normalizeRepo(options.repo || repo)
    const checked = await check({
      repo: targetRepo,
      allowPrerelease: options.allowPrerelease,
      includeNotes: options.includeNotes,
      token: options.token,
      timeoutMs: options.timeoutMs,
      fetchImpl: options.fetchImpl,
    })
    if (!checked.ok) return { ok: false, stage: 'check', ...checked }
    if (!checked.updateAvailable && options.force !== true) {
      return { ok: true, upToDate: true, currentVersion: fromVersion, latestVersion: checked.latestVersion, release: checked.release }
    }
    if (checked.rateLimitFallback && !options.expectedSha256 && options.allowUnverifiedFallback !== true) {
      return {
        ok: false,
        stage: 'integrity-check',
        reason: 'fallback_missing_integrity',
        sourceKind: checked.sourceKind || checked.release?.source || null,
        rateLimitFallback: true,
        error: '当前检查走的是免限流兜底（atom-fallback / redirect-fallback），不含完整 Release 资产与 SHA-256 校验信息。为避免未校验覆盖，已阻止自动安装；请配置 GH_TOKEN 后重试，或前往 GitHub Release 页面手动更新。',
        release: checked.release,
      }
    }
    const source = checked.source
    if (!source?.url) return { ok: false, stage: 'resolve-asset', error: 'no downloadable release asset or source archive found', release: checked.release }
    await mkdir(stagingRoot, { recursive: true })
    const staging = await mkdtemp(join(stagingRoot, 'update-'))
    const archiveName = source.asset?.name || (source.format === 'zip' ? 'source.zip' : 'source.tar.gz')
    const archivePath = join(staging, archiveName.replace(/[^0-9A-Za-z._-]/g, '_'))
    const extractDir = join(staging, 'extracted')
    let backupDir = null
    try {
      const download = await downloadToFile(source.url, archivePath, {
        token: options.token,
        maxBytes: options.maxBytes,
        timeoutMs: options.timeoutMs,
        fetchImpl: options.fetchImpl,
      })
      let expectedSha = options.expectedSha256 ? String(options.expectedSha256).toLowerCase() : null
      if (!expectedSha && source.asset?.digest && /^sha256:[a-f0-9]{64}$/i.test(source.asset.digest)) {
        expectedSha = source.asset.digest.slice(7).toLowerCase()
      }
      if (!expectedSha && source.checksumsAsset?.url) {
        const checksumText = await fetchText(source.checksumsAsset.url, {
          token: options.token,
          timeoutMs: options.timeoutMs,
          fetchImpl: options.fetchImpl,
        })
        const map = parseChecksums(checksumText)
        expectedSha = map[archiveName] || map[source.asset?.name] || null
      }
      if (expectedSha && download.sha256 !== expectedSha) {
        throw new Error(`SHA-256 mismatch: expected ${expectedSha}, got ${download.sha256}`)
      }
      if (!expectedSha && options.allowUnverified !== true && options.allowUnverifiedFallback !== true) {
        throw Object.assign(new Error('update integrity unverified: no asset digest or checksums entry; refusing install (pass allowUnverified to override explicitly)'), { code: 'update-integrity-unverified' })
      }
      if (options.requireSignedManifest === true && !options.signedManifest) {
        throw Object.assign(new Error('signed update manifest required but not provided; refusing install'), { code: 'signed-manifest-required' })
      }
      if (options.signedManifest) {
        const verdict = verifySignedUpdateManifest({ manifest: options.signedManifest.manifest, signature: options.signedManifest.signature, currentVersion: fromVersion, pinnedKeys: options.pinnedUpdateKeys })
        if (!verdict.ok) throw Object.assign(new Error(`signed update manifest refused: ${verdict.code}`), { code: verdict.code })
        if (options.signedManifest.manifest.archiveSha256 !== download.sha256) {
          throw Object.assign(new Error('signed manifest archive hash does not match downloaded archive'), { code: 'signed-manifest-archive-mismatch' })
        }
      }
      // Install transaction (Round 11): journal state through the switch;
      // verification of the extracted tree against the signed manifest
      // happens before anything touches the installed package.
      let installTx = { state: 'prepared', fromVersion, archiveSha256: download.sha256 }
      await extractArchive(archivePath, source.format, extractDir)
      const sourcePkg = findPackageRoot(extractDir, PACKAGE_SUBDIR)
      if (!sourcePkg) throw new Error(`archive does not contain ${PACKAGE_SUBDIR}/package.json`)
      if (options.signedManifest) {
        const tree = verifyTreeAgainstManifestFiles(sourcePkg, options.signedManifest.manifest.files)
        if (!tree.ok) throw Object.assign(new Error(`extracted tree does not match signed manifest: missing=${tree.missing.length} extra=${tree.extra.length} changed=${tree.changed.length}`), { code: 'signed-manifest-tree-mismatch' })
        installTx = transitionInstall(installTx, 'verified').tx
      }
      const sourceInfo = await readPackageVersion(sourcePkg)
      if (!sourceInfo?.version) throw new Error('downloaded package.json has no version')
      if (parseSemver(checked.latestVersion) && parseSemver(sourceInfo.version) && compareVersions(sourceInfo.version, checked.latestVersion) !== 0) {
        throw new Error(`downloaded package version ${sourceInfo.version} does not match release ${checked.latestVersion}`)
      }
      const plan = {
        ok: true,
        repo: targetRepo,
        fromVersion,
        toVersion: sourceInfo.version,
        packageName: sourceInfo.name,
        packageRoot,
        asset: archiveName,
        bytes: download.bytes,
        sha256: download.sha256,
        digestVerified: Boolean(expectedSha),
        release: checked.release,
        dryRun: Boolean(options.dryRun),
      }
      if (options.dryRun) {
        return { ...plan, applied: false, message: 'dryRun: archive validated, installed plugin untouched' }
      }
      if (!existsSync(join(packageRoot, 'package.json'))) throw new Error(`installed package root not found: ${packageRoot}`)
      if (installTx.state === 'prepared') installTx = transitionInstall(installTx, 'verified').tx
      installTx = transitionInstall(installTx, 'installing').tx
      backupDir = await backupPackage(packageRoot, backupsRoot, fromVersion)
      await replaceDirectoryContents(sourcePkg, packageRoot, { preserve: preserve || PRESERVE })
      const installedInfo = await readPackageVersion(packageRoot)
      if (installedInfo?.version !== sourceInfo.version) {
        await replaceDirectoryContents(backupDir, packageRoot, { preserve: preserve || PRESERVE })
        throw new Error('post-copy version check failed; previous files restored')
      }
      if (options.signedManifest) {
        // Post-switch verification: what is installed must still match the
        // signed manifest (preserved user files excluded from exact match
        // by checking only manifest-listed files are present and unchanged).
        const post = verifyTreeAgainstManifestFiles(packageRoot, options.signedManifest.manifest.files)
        const onlyExtra = post.ok || (post.missing.length === 0 && post.changed.length === 0 && post.violations.length === 0)
        if (!onlyExtra) {
          await replaceDirectoryContents(backupDir, packageRoot, { preserve: preserve || PRESERVE })
          throw Object.assign(new Error('post-install tree does not match signed manifest; previous files restored'), { code: 'post-install-tree-mismatch' })
        }
      }
      installTx = transitionInstall(installTx, 'committed').tx
      let reload = null
      if (options.reload === false) {
        reload = { status: 'not-requested', hotReloaded: false }
      } else {
        reload = scheduleReload()
      }
      await updateState(state => {
        const entry = {
          at: new Date().toISOString(),
          fromVersion,
          toVersion: sourceInfo.version,
          from: fromVersion,
          to: sourceInfo.version,
          backupDir,
          sha256: download.sha256,
          digestVerified: Boolean(expectedSha),
          signedManifest: Boolean(options.signedManifest),
          installTxState: installTx.state,
          releaseTag: checked.release?.tag || null,
        }
        state.lastUpdate = entry
        state.history = [...(state.history || []), entry].slice(-20)
      })
      return {
        ...plan,
        applied: true,
        backupDir,
        reload,
        message: reload?.scheduled
          ? 'Plugin files updated; HMR hot reload scheduled. Re-check status in a few seconds.'
          : 'Plugin files updated; reload DSH to load the new code.',
      }
    } catch (error) {
      if (backupDir && existsSync(backupDir)) {
        try { await replaceDirectoryContents(backupDir, packageRoot, { preserve: preserve || PRESERVE }) } catch {}
      }
      return {
        ok: false,
        stage: 'apply',
        error: redactSecrets(error?.message || error, resolveToken(options)),
        fromVersion,
        latestVersion: checked.latestVersion,
        backupDir,
        restored: Boolean(backupDir),
      }
    } finally {
      await rm(staging, { recursive: true, force: true }).catch(() => {})
    }
  }

  const rollback = async (options = {}) => {
    const backups = await listBackups(backupsRoot)
    const resolvedBackupsRoot = resolve(backupsRoot)
    const chosen = options.backupDir
      ? { dir: resolve(options.backupDir), name: options.backupDir }
      : backups[0]
    if (options.backupDir) {
      if (String(options.backupDir).includes('\0')) {
        return { ok: false, error: 'backupDir must not contain null bytes', backupsRoot }
      }
      if (!chosen.dir.startsWith(resolvedBackupsRoot + sep)) {
        return { ok: false, error: 'backupDir must stay inside backupsRoot', backupsRoot }
      }
      const st = await lstat(chosen.dir).catch(() => null)
      if (st && st.isSymbolicLink()) {
        return { ok: false, error: 'backupDir must not be a symbolic link', backupsRoot }
      }
      const canonRoot = await realpath(resolvedBackupsRoot).catch(() => null)
      const canonChosen = await realpath(chosen.dir).catch(() => null)
      if (canonRoot && canonChosen && !canonChosen.startsWith(canonRoot + sep)) {
        return { ok: false, error: 'backupDir must stay inside backupsRoot', backupsRoot }
      }
    }
    if (!chosen || !existsSync(join(chosen.dir, 'package.json'))) {
      return { ok: false, error: 'no backup available', backupsRoot, backups }
    }
    const currentVersion = await getVersion()
    const backupInfo = await readPackageVersion(chosen.dir)
    try {
      await replaceDirectoryContents(chosen.dir, packageRoot, { preserve: preserve || PRESERVE })
      const reload = options.reload === false ? { status: 'not-requested', hotReloaded: false } : scheduleReload()
      await updateState(state => {
        state.lastUpdate = {
          at: new Date().toISOString(),
          fromVersion: currentVersion,
          toVersion: backupInfo?.version || 'unknown',
          from: currentVersion,
          to: backupInfo?.version || 'unknown',
          backupDir: chosen.dir,
          action: 'rollback',
        }
      })
      return {
        ok: true,
        rolledBack: true,
        fromVersion: currentVersion,
        toVersion: backupInfo?.version || null,
        backupDir: chosen.dir,
        reload,
        message: 'Backup restored; HMR reload scheduled.',
      }
    } catch (error) {
      return { ok: false, error: redactSecrets(error?.message || error, resolveToken({})), backupDir: chosen.dir }
    }
  }

  return { repo, packageRoot, stateDir, backupsRoot, getVersion, status, check, apply, rollback, hotReload, scheduleReload }
}
