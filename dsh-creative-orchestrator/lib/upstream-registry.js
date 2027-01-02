import { createHash } from 'node:crypto'
import { parseSemver, compareVersions, isPrerelease } from './github-updater.js'

export const UPSTREAM_REGISTRY_PARTITION = 'upstream-registry'
export const UPSTREAM_REGISTRY_SCHEMA = 'dsh-upstream-registry/v1'
export const UPSTREAM_REGISTRY_REVISION = 1
export const DEFAULT_CHECK_INTERVAL_HOURS = 24
export const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000
export const DEFAULT_BACKOFF_BASE_MS = 30 * 1000
export const DEFAULT_BACKOFF_MAX_MS = 30 * 60 * 1000
export const GITHUB_API_BASE = 'https://api.github.com'

const A_SEEDS = [
  { id: 'a-better-effects', name: 'BetterEffects', repo: 'FELIXDAD/BetterEffects', kind: 'effect-library', pinnedVersion: null, channel: 'stable', checkIntervalHours: 24, assetPattern: null, license: 'unknown', attribution: 'FELIXDAD/BetterEffects', autoUpdate: false },
  { id: 'a-effectcraft', name: 'EffectCraft', repo: 'storytold/effectcraft', kind: 'effect-engine', pinnedVersion: null, channel: 'stable', checkIntervalHours: 24, assetPattern: null, license: 'unknown', attribution: 'storytold/effectcraft', autoUpdate: false },
  { id: 'a-colab-cli', name: 'Google Colab CLI', repo: 'googlecolab/colab-cli', kind: 'runtime-tool', pinnedVersion: null, channel: 'stable', checkIntervalHours: 24, assetPattern: null, license: 'unknown', attribution: 'googlecolab/colab-cli', autoUpdate: false },
  { id: 'a-cloudflared', name: 'cloudflared', repo: 'cloudflare/cloudflared', kind: 'network-runtime', pinnedVersion: null, channel: 'stable', checkIntervalHours: 24, assetPattern: null, license: 'Apache-2.0', attribution: 'Cloudflare', autoUpdate: false },
  { id: 'a-ffmpeg', name: 'FFmpeg', repo: 'FFmpeg/FFmpeg', kind: 'media-runtime', pinnedVersion: null, channel: 'stable', checkIntervalHours: 24, assetPattern: null, license: 'LGPL-2.1-or-later-or-GPL-2.0-or-later', attribution: 'FFmpeg Project', autoUpdate: false },
]

const B_REPOS = [
  'Ar9av/framesmith', 'BubbleBrainBB/BB-Video', 'Codeptor/ascii-dither-shader', 'CyberTimon/RapidRAW',
  'FireRedTeam/FireRed-OpenStoryline', 'Gruver87/dup-presenter', 'IamNishant51/Blender-MCP', 'Immunogenic-prismspectroscope589/Blender_mcp',
  'JularDepick/Agent-Video-Driver', 'JuneYaooo/rea-video', 'MengTo/Skills', 'Motionsites-AI/claude-skill',
  'Predidit/KazumiRules', 'Samffprice/loopcut', 'YeJe-cpu/SeeCut', 'Youtich-A/llc-pv-skill',
  'apekshik/anyscene', 'bangtutorial/bang-motion', 'calesthio/generative-media-skills', 'cloudflare/cloudflared',
  'eakbulut/foley', 'fourzkw/dsh-drawai', 'freshtechbro/claudedesignskills', 'givemotion/givemotion',
  'google-gemini/gemini-cli', 'heygen-com/hyperframes', 'iart-ai/awesome-motion-skills', 'itsloukman/telestrator',
  'kajisho5/ffmpeg-skill', 'komako-workshop/stringers', 'lampo-vr/lampo', 'lonecatone23/ComfyUI_LC_AV_nodes',
  'lyswhut/lx-music-source', 'mao-data/vidcut', 'maotoumao/MusicFreePlugins', 'mromidev/claude-animated-shorts',
  'nexu-io/openmotion', 'openmontageinc/openmontage', 'owoevan-dev/sfx-skill', 'pinepaper/mcp-server',
  'remotion-dev/skills', 'renezander030/capcut-cli', 'ronak-create/FableCut', 'sasateguh/awesome-ai-video-for-creators',
  'shitagaki-lab/see-through', 'simon-lowes/montage', 'sirdath/frontendmaxxing', 'sirioberati/ai-filmmaking-camera-control-seedance-2-5',
  'sirlifehacker/open-story', 'soCzech/TransNetV2', 'storytold/effectcraft', 'thuann-vn/claude-3d-animated-shorts',
  'vargHQ/awesome-ai-video-agents', 'wyzowl/sfx-kit',
]

const slug = repo => repo.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const B_SEEDS = B_REPOS.map((repo, index) => ({
  id: `b-${String(index + 1).padStart(2, '0')}-${slug(repo)}`,
  name: repo.split('/')[1], repo, kind: 'community-upstream', pinnedVersion: null,
  channel: 'stable', checkIntervalHours: 24, assetPattern: null, license: 'unknown',
  attribution: repo, autoUpdate: false,
}))

export const UPSTREAM_REGISTRY_SEED = Object.freeze([...A_SEEDS, ...B_SEEDS].map(item => Object.freeze({
  ...item, lastCheck: null, lastResult: null,
})))

const clone = value => structuredClone(value)
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const normalizeRepo = repo => {
  if (typeof repo !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) throw new TypeError('repo must be owner/repository')
  return repo
}
const normalizeEntry = (entry, previous = null) => {
  if (!isRecord(entry)) throw new TypeError('registry entry must be an object')
  const repo = normalizeRepo(entry.repo)
  const id = typeof entry.id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,95}$/.test(entry.id) ? entry.id : null
  if (!id) throw new TypeError('entry id is invalid')
  const name = typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim().slice(0, 160) : repo.split('/')[1]
  const channel = entry.channel === 'prerelease' ? 'prerelease' : 'stable'
  const interval = Number(entry.checkIntervalHours)
  const pinnedVersion = entry.pinnedVersion == null || entry.pinnedVersion === '' ? null : String(entry.pinnedVersion).trim().replace(/^v/i, '')
  if (pinnedVersion && !parseSemver(pinnedVersion)) throw new TypeError(`invalid pinnedVersion for ${id}`)
  const rawAssetPattern = typeof entry.assetPattern === 'string'
    ? entry.assetPattern.trim()
    : ''
  const assetPattern = rawAssetPattern ? rawAssetPattern.slice(0, 240) : null
  if (assetPattern !== null) {
    try {
      new RegExp(assetPattern, 'i')
    } catch (error) {
      throw new TypeError(
        `invalid assetPattern for ${id}: ${String(error?.message || error)}`,
      )
    }
  }
  return {
    id, name, repo, kind: typeof entry.kind === 'string' && entry.kind ? entry.kind.slice(0, 80) : 'community-upstream',
    pinnedVersion, channel,
    checkIntervalHours: Number.isFinite(interval) ? Math.max(1, Math.min(24 * 30, Math.floor(interval))) : DEFAULT_CHECK_INTERVAL_HOURS,
    assetPattern,
    license: typeof entry.license === 'string' ? entry.license.slice(0, 120) : 'unknown',
    attribution: typeof entry.attribution === 'string' ? entry.attribution.slice(0, 240) : repo,
    autoUpdate: entry.autoUpdate === true,
    lastCheck: entry.lastCheck ?? previous?.lastCheck ?? null,
    lastResult: entry.lastResult ?? previous?.lastResult ?? null,
  }
}

function normalizeDocument(raw) {
  if (!isRecord(raw)) return { schema: UPSTREAM_REGISTRY_SCHEMA, revision: 0, entries: clone(UPSTREAM_REGISTRY_SEED) }
  const source = Array.isArray(raw.entries) ? raw.entries : UPSTREAM_REGISTRY_SEED
  const entries = source.map(item => normalizeEntry(item))
  const ids = new Set()
  for (const entry of entries) {
    if (ids.has(entry.id)) throw new TypeError(`duplicate upstream id: ${entry.id}`)
    ids.add(entry.id)
  }
  return { schema: UPSTREAM_REGISTRY_SCHEMA, revision: Number.isSafeInteger(raw.revision) && raw.revision >= 0 ? raw.revision : 0, entries }
}

function retryAfterMs(response, now) {
  const raw = response?.headers?.get?.('retry-after')
  if (!raw) return null
  const seconds = Number(raw)
  if (Number.isFinite(seconds) && seconds >= 0) return Math.min(24 * 60 * 60 * 1000, seconds * 1000)
  const date = Date.parse(raw)
  return Number.isFinite(date) ? Math.max(0, Math.min(24 * 60 * 60 * 1000, date - now)) : null
}

function githubHeaders(token) {
  return {
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
    'user-agent': 'DSH-Creative-Orchestrator-Upstream-Registry',
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  }
}

export function createUpstreamRegistry({
  moduleConfigStore = null,
  readConfig = null,
  writeConfig = null,
  fetchImpl = globalThis.fetch,
  token = '',
  now = () => Date.now(),
  cacheTtlMs = DEFAULT_CACHE_TTL_MS,
  backoffBaseMs = DEFAULT_BACKOFF_BASE_MS,
  backoffMaxMs = DEFAULT_BACKOFF_MAX_MS,
  apiBase = GITHUB_API_BASE,
  updateExecutor = null,
} = {}) {
  if (typeof fetchImpl !== 'function') throw new TypeError('fetchImpl must be a function')
  const cache = new Map()
  const failures = new Map()
  let document = null
  let loadPromise = null

  const readStore = async () => {
    if (typeof readConfig === 'function') return readConfig(UPSTREAM_REGISTRY_PARTITION)
    if (moduleConfigStore && typeof moduleConfigStore.read === 'function') {
      return moduleConfigStore.read(UPSTREAM_REGISTRY_PARTITION)
    }
    return null
  }
  const writeStore = async (value, expectedRevision) => {
    const options = { expectedRevision, mode: 0o600, atomic: true }
    if (typeof writeConfig === 'function') return writeConfig(UPSTREAM_REGISTRY_PARTITION, value, options)
    if (moduleConfigStore && typeof moduleConfigStore.write === 'function') {
      return moduleConfigStore.write(UPSTREAM_REGISTRY_PARTITION, value, options)
    }
    throw new Error('module-config-store write interface is unavailable')
  }
  const load = async ({ force = false } = {}) => {
    if (document && !force) return clone(document)
    if (loadPromise && !force) return clone(await loadPromise)
    loadPromise = (async () => {
      const stored = await readStore()
      const payload = isRecord(stored) && 'value' in stored ? stored.value : stored
      document = normalizeDocument(payload)
      if (isRecord(stored) && Number.isSafeInteger(stored.revision)) document.revision = stored.revision
      return document
    })()
    try { return clone(await loadPromise) } finally { loadPromise = null }
  }
  const save = async (entries, { clearCache = true } = {}) => {
    const current = await load()
    const normalized = entries.map(entry => normalizeEntry(entry, current.entries.find(item => item.id === entry.id)))
    const ids = new Set()
    for (const entry of normalized) {
      if (ids.has(entry.id)) throw new TypeError(`duplicate upstream id: ${entry.id}`)
      ids.add(entry.id)
    }
    const next = { schema: UPSTREAM_REGISTRY_SCHEMA, revision: current.revision + 1, entries: normalized }
    const result = await writeStore(next, current.revision)
    if (isRecord(result) && result.ok === false) throw Object.assign(new Error(result.error || 'upstream registry write failed'), { code: result.code || 'write-failed' })
    document = { ...next, revision: Number.isSafeInteger(result?.revision) ? result.revision : next.revision }
    if (clearCache) cache.clear()
    return clone(document)
  }
  const status = async () => {
    const current = await load()
    return { ok: true, schema: current.schema, revision: current.revision, count: current.entries.length, entries: clone(current.entries), cacheEntries: cache.size }
  }
  const configure = async ({ entries, upsert, removeIds } = {}) => {
    const current = await load()
    let nextEntries = clone(current.entries)
    if (Array.isArray(entries)) nextEntries = entries
    if (Array.isArray(removeIds) && removeIds.length) {
      const remove = new Set(removeIds)
      nextEntries = nextEntries.filter(item => !remove.has(item.id))
    }
    if (upsert !== undefined) {
      const updates = Array.isArray(upsert) ? upsert : [upsert]
      for (const item of updates) {
        const normalized = normalizeEntry(item, nextEntries.find(entry => entry.id === item.id))
        const index = nextEntries.findIndex(entry => entry.id === normalized.id)
        if (index < 0) nextEntries.push(normalized)
        else nextEntries[index] = normalized
      }
    }
    const saved = await save(nextEntries)
    return { ok: true, revision: saved.revision, count: saved.entries.length, entries: clone(saved.entries) }
  }
  const check = async ({ id = null, allowPrerelease = false, force = false, timeoutMs = 15000 } = {}) => {
    const current = await load()
    const selected = id ? current.entries.filter(item => item.id === id) : current.entries
    if (id && !selected.length) return { ok: false, error: 'upstream-not-found', id }
    const results = []
    for (const entry of selected) {
      const checkedAt = new Date(now()).toISOString()
      const cacheKey = `${entry.repo}:${entry.channel}:${allowPrerelease === true}`
      const cached = cache.get(cacheKey)
      if (!force && cached && now() - cached.at < cacheTtlMs) {
        results.push({ ...clone(cached.result), cached: true })
        continue
      }
      const failure = failures.get(cacheKey)
      if (!force && failure && now() < failure.nextAt) {
        results.push({ ok: false, id: entry.id, repo: entry.repo, error: 'backoff', retryAt: new Date(failure.nextAt).toISOString(), failures: failure.count })
        continue
      }
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), Math.max(1000, Math.min(120000, Number(timeoutMs) || 15000)))
      try {
        const response = await fetchImpl(`${apiBase}/repos/${entry.repo}/releases?per_page=100`, { method: 'GET', headers: githubHeaders(token), signal: controller.signal })
        if (!response?.ok) {
          const wait = retryAfterMs(response, now())
          const previous = failures.get(cacheKey)?.count || 0
          const count = previous + 1
          const delay = Math.min(backoffMaxMs, Math.max(wait || 0, backoffBaseMs * (2 ** Math.min(count - 1, 16))))
          const state = { count, nextAt: now() + delay }
          failures.set(cacheKey, state)
          results.push({ ok: false, id: entry.id, repo: entry.repo, status: response?.status || 0, error: response?.status === 404 ? 'no-releases' : 'github-http-error', retryAt: new Date(state.nextAt).toISOString(), failures: count })
          continue
        }
        const releases = await response.json()
        if (!Array.isArray(releases)) throw new TypeError('GitHub releases response must be an array')
        const candidates = releases.filter(release => {
          const version = String(release?.tag_name || '').replace(/^v/i, '')
          if (!parseSemver(version)) return false
          const prerelease = release.prerelease === true || isPrerelease(version)
          return (allowPrerelease === true || entry.channel === 'prerelease' ? true : !prerelease)
            && (entry.channel === 'prerelease' || allowPrerelease === true || !prerelease)
        }).sort((a, b) => compareVersions(String(b.tag_name).replace(/^v/i, ''), String(a.tag_name).replace(/^v/i, '')))
        const latest = candidates[0] || null
        const pinned = entry.pinnedVersion
        const result = {
          ok: true, id: entry.id, repo: entry.repo, checkedAt,
          latestVersion: latest ? String(latest.tag_name).replace(/^v/i, '') : null,
          pinnedVersion: pinned,
          updateAvailable: Boolean(latest && pinned && compareVersions(String(latest.tag_name).replace(/^v/i, ''), pinned) > 0),
          release: latest ? { tag: latest.tag_name, name: latest.name || '', url: latest.html_url || '', publishedAt: latest.published_at || null, prerelease: latest.prerelease === true, body: latest.body || '', assets: (latest.assets || []).filter(asset => !entry.assetPattern || new RegExp(entry.assetPattern, 'i').test(asset.name || '')).map(asset => ({ name: asset.name, url: asset.browser_download_url || '', size: asset.size || 0, ...(typeof asset.digest === 'string' && asset.digest ? { digest: asset.digest } : {}) })) } : null,
          cached: false,
        }
        failures.delete(cacheKey)
        cache.set(cacheKey, { at: now(), result: clone(result) })
        while (cache.size > 128) cache.delete(cache.keys().next().value)
        results.push(result)
      } catch (error) {
        const previous = failures.get(cacheKey)?.count || 0
        const count = previous + 1
        const delay = Math.min(backoffMaxMs, backoffBaseMs * (2 ** Math.min(count - 1, 16)))
        const state = { count, nextAt: now() + delay }
        failures.set(cacheKey, state)
        results.push({ ok: false, id: entry.id, repo: entry.repo, error: error?.name === 'AbortError' ? 'timeout' : 'fetch-failed', message: String(error?.message || error).slice(0, 240), retryAt: new Date(state.nextAt).toISOString(), failures: count })
      } finally {
        clearTimeout(timeout)
      }
    }
    const checkedAt = new Date(now()).toISOString()
    const byId = new Map(results.filter(item => item.ok).map(item => [item.id, item]))
    if (byId.size) {
      const updated = current.entries.map(entry => byId.has(entry.id) ? { ...entry, lastCheck: checkedAt, lastResult: { latestVersion: byId.get(entry.id).latestVersion, updateAvailable: byId.get(entry.id).updateAvailable } } : entry)
      try { await save(updated, { clearCache: false }) } catch { /* release check remains useful when persistence is unavailable */ }
    }
    return { ok: results.every(item => item.ok), checkedAt, results }
  }
  const notImplemented = async ({ id = null } = {}) => ({ status: 501, body: { ok: false, error: 'not-implemented', ...(id ? { id } : {}) } })
  const update = async (options = {}) => {
    if (!updateExecutor || typeof updateExecutor.update !== 'function') return notImplemented(options)
    return updateExecutor.update(options)
  }
  const rollback = async (options = {}) => {
    if (!updateExecutor || typeof updateExecutor.rollback !== 'function') return notImplemented(options)
    return updateExecutor.rollback(options)
  }

  return Object.freeze({
    status, check, configure, update, rollback,
    load: () => load(),
    clearCache: () => { cache.clear(); failures.clear(); return { ok: true } },
  })
}

export function upstreamRegistrySeedDigest() {
  return createHash('sha256').update(JSON.stringify(UPSTREAM_REGISTRY_SEED)).digest('hex')
}
