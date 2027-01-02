import { execFile } from 'node:child_process'
import { access } from 'node:fs/promises'
import { isAbsolute, resolve as resolvePath } from 'node:path'
/**
 * Pluggable Media Source Registries & Video Link Parser Adapters:
 * 1. MusicFree / LX Music (洛雪音乐) compatible plugin source schema + auto-music mutex rule
 * 2. Kazumi rule repositories (defaults to official MIT-licensed GitHub Predidit/KazumiRules)
 * 3. Direct-link video parser classifier & safe yt-dlp argument builder for Auto Study
 */

export const OFFICIAL_AUDIO_SOURCES = Object.freeze([
  Object.freeze({
    id: 'musicfree-official-plugins',
    format: 'musicfree',
    executionScope: 'registry-only',
    capabilitiesNote: 'Descriptor registry and validation only; no built-in song search or download execution.',
    name: 'MusicFreePlugins (Official GitHub)',
    version: '1.0.0',
    repoUrl: 'https://github.com/maotoumao/MusicFreePlugins',
    sourceUrl: 'https://raw.githubusercontent.com/maotoumao/MusicFreePlugins/master/plugins.json',
    builtin: true,
    enabled: true,
  }),
  Object.freeze({
    id: 'lx-music-official-source',
    format: 'lx-music',
    executionScope: 'registry-only',
    capabilitiesNote: 'Descriptor registry and validation only; no built-in song search or download execution.',
    name: 'lx-music-source (Official GitHub)',
    version: '1.0.0',
    repoUrl: 'https://github.com/lyswhut/lx-music-source',
    sourceUrl: 'https://github.com/lyswhut/lx-music-source',
    license: 'MIT',
    builtin: true,
    enabled: true,
  }),
])

export const OFFICIAL_KAZUMI_RULES_REPO = Object.freeze({
  id: 'kazumi-official',
  name: 'KazumiRules (Official GitHub)',
  executionScope: 'rule-validation-and-registry-only',
  capabilitiesNote: 'Kazumi rule schema validation and repo metadata registry only; no XPath execution or anime playback.',
  repoUrl: 'https://github.com/Predidit/KazumiRules',
  indexUrl: 'https://raw.githubusercontent.com/Predidit/KazumiRules/main/index.json',
  license: 'MIT',
  builtin: true,
  enabled: true,
})

const KAZUMI_REQUIRED_FIELDS = ['name', 'version', 'baseURL', 'searchURL', 'searchList', 'searchName', 'searchResult']

const VIDEO_PLATFORM_RULES = Object.freeze([
  { id: 'bilibili', label: 'Bilibili (B站)', hosts: ['bilibili.com', 'b23.tv'] },
  { id: 'douyin', label: 'Douyin (抖音)', hosts: ['douyin.com', 'iesdouyin.com'] },
  { id: 'tiktok', label: 'TikTok', hosts: ['tiktok.com', 'vm.tiktok.com'] },
  { id: 'youtube', label: 'YouTube', hosts: ['youtube.com', 'youtu.be'] },
])

function isSafeHttpsUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim())
    return u.protocol === 'https:' && !u.username && !u.password
  } catch {
    return false
  }
}

// Muse adaptation (r111, pending GPT confirmation): Kazumi `api` is a capability
// level, documented to 5 with real rules at 8/9 (kazumi-sources-REVIEW); this
// plugin only validates/stores, so levels 1-9 are supported, not just 1.
const KAZUMI_SUPPORTED_API_LEVELS = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9])
const KAZUMI_SUPPORTED_TYPES = new Set(['anime'])

const KAZUMI_CREDENTIAL_FIELD =
  /(?:^|[_-])(password|passwd|token|secret|credential|authorization|cookie|api[_-]?key)(?:$|[_-])/i

function cloneJsonValue(value) {
  return JSON.parse(JSON.stringify(value))
}

function containsCredentialField(value, path = '$') {
  if (!value || typeof value !== 'object') return null

  for (const [key, child] of Object.entries(value)) {
    if (KAZUMI_CREDENTIAL_FIELD.test(key)) {
      return `${path}.${key}`
    }

    const nested = containsCredentialField(child, `${path}.${key}`)
    if (nested) return nested
  }

  return null
}

function parseKazumiRulesInput(input) {
  let value = input

  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      return {
        ok: false,
        error: 'import payload is not valid JSON',
      }
    }
  }

  if (Array.isArray(value)) {
    return { ok: true, rules: value }
  }

  if (
    value &&
    typeof value === 'object' &&
    Array.isArray(value.rules)
  ) {
    return { ok: true, rules: value.rules }
  }

  return {
    ok: false,
    error: 'import payload must be a rules array or an object containing rules',
  }
}

/**
 * Validate a user-provided Kazumi rule.
 *
 * This plugin validates and stores rule data only. It does not execute XPath,
 * fetch rule endpoints, or provide anime playback.
 */
export function validateKazumiRule(rule) {
  if (!rule || typeof rule !== 'object' || Array.isArray(rule)) {
    return {
      ok: false,
      status: 'invalid',
      errors: ['rule must be a JSON object'],
      normalized: null,
    }
  }

  let cloned

  try {
    cloned = cloneJsonValue(rule)
  } catch {
    return {
      ok: false,
      status: 'invalid',
      errors: ['rule must contain JSON-serializable values only'],
      normalized: null,
    }
  }

  const errors = []

  for (const field of KAZUMI_REQUIRED_FIELDS) {
    if (
      typeof cloned[field] !== 'string' ||
      !cloned[field].trim()
    ) {
      errors.push(`missing or invalid required field: ${field}`)
    }
  }

  if (
    typeof cloned.baseURL === 'string' &&
    cloned.baseURL.trim() &&
    !isSafeHttpsUrl(cloned.baseURL)
  ) {
    errors.push(
      'baseURL must be a valid https URL without embedded credentials',
    )
  }

  const credentialPath = containsCredentialField(cloned)
  if (credentialPath) {
    errors.push(`credential-bearing field is not supported: ${credentialPath}`)
  }

  const apiLevel = cloned.api !== undefined
    ? Number(cloned.api)
    : 1

  if (
    !Number.isInteger(apiLevel) ||
    apiLevel < 1 ||
    apiLevel > 10
  ) {
    errors.push('api must be an integer between 1 and 10')
  }

  if (errors.length) {
    return {
      ok: false,
      status: 'invalid',
      executionScope: 'rule-validation-and-registry-only',
      capabilitiesNote:
        'Kazumi rule schema validation only; rules are not fetched, executed, or played inside this plugin.',
      errors,
      normalized: null,
    }
  }

  const type = String(cloned.type || 'anime').trim()

  // Keep the complete JSON rule. Do not project it onto a reduced schema:
  // fields such as searchList/searchName/searchResult are semantic rule data.
  const normalized = {
    ...cloned,
    type,
    api: apiLevel,
    name: cloned.name.trim(),
    version: cloned.version.trim(),
    baseURL: cloned.baseURL.trim(),
    searchURL: cloned.searchURL.trim(),
  }

  const unsupported = []

  if (!KAZUMI_SUPPORTED_API_LEVELS.has(apiLevel)) {
    unsupported.push(`unsupported Kazumi API level: ${apiLevel}`)
  }

  if (!KAZUMI_SUPPORTED_TYPES.has(type)) {
    unsupported.push(`unsupported Kazumi rule type: ${type}`)
  }

  const status = unsupported.length ? 'unsupported' : 'valid'

  return {
    ok: status === 'valid',
    status,
    executionScope: 'rule-validation-and-registry-only',
    capabilitiesNote:
      'Kazumi rule schema validation only; rules are not fetched, executed, or played inside this plugin.',
    errors: [],
    unsupported,
    normalized,
  }
}

/**
 * Validate an entire import before making any registry changes.
 *
 * Any invalid or unsupported item rejects the complete import.
 */
export function validateKazumiRulesImport(input) {
  const parsed = parseKazumiRulesInput(input)

  if (!parsed.ok) {
    return {
      ok: false,
      status: 'invalid',
      errors: [parsed.error],
      rules: [],
      invalid: [],
      unsupported: [],
    }
  }

  const rules = []
  const invalid = []
  const unsupported = []
  const seenNames = new Set()

  for (let index = 0; index < parsed.rules.length; index += 1) {
    const result = validateKazumiRule(parsed.rules[index])

    if (result.status === 'invalid') {
      invalid.push({
        index,
        status: 'invalid',
        errors: result.errors,
      })
      continue
    }

    if (result.status === 'unsupported') {
      unsupported.push({
        index,
        status: 'unsupported',
        reasons: result.unsupported,
      })
      continue
    }

    const nameKey = result.normalized.name.toLowerCase()

    if (seenNames.has(nameKey)) {
      invalid.push({
        index,
        status: 'invalid',
        errors: [`duplicate rule name: ${result.normalized.name}`],
      })
      continue
    }

    seenNames.add(nameKey)
    rules.push(result.normalized)
  }

  const ok = invalid.length === 0 && unsupported.length === 0

  return {
    ok,
    status: ok
      ? 'valid'
      : invalid.length
        ? 'invalid'
        : 'unsupported',
    errors: invalid,
    invalid,
    unsupported,
    rules: ok ? rules : [],
  }
}

/**
 * Export user rules only.
 *
 * This function intentionally accepts only a user-rule collection. It does
 * not accept or serialize repository, audio-source, or credential state.
 */
export function exportKazumiRules(userRules) {
  const values = userRules instanceof Map
    ? [...userRules.values()]
    : Array.isArray(userRules)
      ? userRules
      : null

  if (!values) {
    return {
      ok: false,
      error: 'userRules must be an array or Map',
      data: null,
    }
  }

  const validated = validateKazumiRulesImport(values)

  if (!validated.ok) {
    return {
      ok: false,
      status: validated.status,
      errors: validated.invalid,
      unsupported: validated.unsupported,
      data: null,
    }
  }

  return {
    ok: true,
    status: 'valid',
    data: {
      schemaVersion: 1,
      rules: validated.rules.map(rule => cloneJsonValue(rule)),
    },
  }
}

/**
 * Validate a MusicFree or LX Music (洛雪音乐) compatible plugin source descriptor.
 */
export function validateAudioSourcePlugin(plugin) {
  if (!plugin || typeof plugin !== 'object' || Array.isArray(plugin)) {
    return { ok: false, executionScope: 'registry-only', errors: ['plugin must be an object'] }
  }
  const errors = []
  const isOfficialMusicFreeItem = !plugin.format && typeof plugin.url === 'string'
  const format = String(plugin.format || 'musicfree').toLowerCase()
  if (!['musicfree', 'lx-music'].includes(format)) {
    errors.push('format must be "musicfree" or "lx-music"')
  }
  const name = String(plugin.name || '').trim()
  if (!name) errors.push('name is required')
  const rawSourceUrl = plugin.sourceUrl ?? (isOfficialMusicFreeItem ? plugin.url : undefined)
  if (rawSourceUrl !== undefined && rawSourceUrl !== null && String(rawSourceUrl).trim() !== '') {
    if (!isSafeHttpsUrl(rawSourceUrl)) {
      errors.push('sourceUrl must be a valid https URL without embedded credentials')
    }
  } else if (isOfficialMusicFreeItem) {
    errors.push('url must be a non-empty https URL')
  }
  return {
    ok: errors.length === 0,
    executionScope: 'registry-only',
    capabilitiesNote: 'Descriptor registry and validation only; no built-in song search or download execution.',
    errors,
    normalized: errors.length === 0 ? {
      id: String(plugin.id || `${format}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`).slice(0, 64),
      format,
      name,
      version: String(plugin.version || '1.0.0').trim(),
      sourceUrl: rawSourceUrl ? String(rawSourceUrl).trim() : null,
      executionScope: 'registry-only',
      enabled: plugin.enabled !== false,
    } : null,
  }
}

/**
 * Normalize an official MusicFree `plugins.json` manifest (`{ desc, plugins: [{ name, url, version }] }`).
 */
export function normalizeMusicFreePluginsManifest(manifest) {
  if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.plugins)) {
    return {
      ok: false,
      executionScope: 'registry-only',
      capabilitiesNote: 'Descriptor registry and validation only; no built-in song search or download execution.',
      errors: ['manifest must be an object with a plugins array'],
      plugins: [],
      invalid: [],
    }
  }
  const plugins = []
  const invalid = []
  for (let i = 0; i < manifest.plugins.length; i++) {
    const v = validateAudioSourcePlugin(manifest.plugins[i])
    if (v.ok) plugins.push(v.normalized)
    else invalid.push({ index: i, errors: v.errors })
  }
  return {
    ok: invalid.length === 0 && plugins.length > 0,
    desc: typeof manifest.desc === 'string' ? manifest.desc.trim() : null,
    executionScope: 'registry-only',
    capabilitiesNote: 'Descriptor registry and validation only; no built-in song search or download execution.',
    plugins,
    invalid,
  }
}

/**
 * Mutual-exclusion gate for Auto Music selection (Quick Setting ⑭ ①):
 * Never auto-pick or overwrite music if the user already uploaded or specified a track.
 */
export function evaluateAutoMusicPolicy({
  autoMusicEnabled = false,
  userUploadedAudio = false,
  userSpecifiedMusic = false,
} = {}) {
  if (userUploadedAudio) {
    return { allowed: false, reason: 'user-uploaded-audio-present' }
  }
  if (userSpecifiedMusic) {
    return { allowed: false, reason: 'user-specified-music-present' }
  }
  if (!autoMusicEnabled) {
    return { allowed: false, reason: 'auto-music-disabled' }
  }
  return { allowed: true, reason: 'auto-music-eligible' }
}

/**
 * Classify a direct video link into supported Auto Study platforms.
 */
export function classifyVideoPlatformUrl(rawUrl) {
  let u
  try {
    u = new URL(String(rawUrl || '').trim())
  } catch {
    return { ok: false, platform: null, error: 'invalid URL' }
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') {
    return { ok: false, platform: null, error: 'unsupported protocol' }
  }
  if (u.username || u.password) {
    return { ok: false, platform: null, error: 'embedded credentials rejected' }
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, '')
  for (const rule of VIDEO_PLATFORM_RULES) {
    if (rule.hosts.some(h => host === h || host.endsWith('.' + h))) {
      return { ok: true, platform: rule.id, label: rule.label, url: u.toString() }
    }
  }
  return { ok: false, platform: 'unknown', label: '未知平台', url: u.toString(), error: 'unsupported host' }
}

/**
 * Build a safe, shell-free yt-dlp argument array for downloading/analyzing reference video links.
 */
export function buildSafeVideoParseCommand({ url, outputDir = 'auto-study-media', metadataOnly = true } = {}) {
  const classified = classifyVideoPlatformUrl(url)
  if (!classified.ok) return { ok: false, error: classified.error, platform: classified.platform }
  const rawDir = String(outputDir || 'auto-study-media').trim()
  const resolvedDir = isAbsolute(rawDir)
    ? resolvePath(rawDir)
    : resolvePath(
        rawDir
          .replace(/\\/g, '/')
          .split('/')
          .filter(seg => seg && seg !== '.' && seg !== '..')
          .join('/') || 'auto-study-media'
      )

  const args = metadataOnly
    ? ['--dump-single-json', '--no-playlist', '--no-warnings', classified.url]
    : ['--no-playlist', '-f', 'bestvideo[height<=1080]+bestaudio/best[height<=1080]', '-o', `${resolvedDir}/%(id)s.%(ext)s`, classified.url]

  return {
    ok: true,
    platform: classified.platform,
    label: classified.label,
    bin: 'yt-dlp',
    args,
    shell: false,
  }
}

/**
 * In-memory pluggable registry for Audio Sources, Kazumi Rule Repos, and Video Parsers.
 */
export function createMediaSourceRegistry({
  initialAudioSources = [],
  initialKazumiRepos = [],
  initialKazumiRules = [],
} = {}) {
  const audioSources = new Map(OFFICIAL_AUDIO_SOURCES.map(s => [s.id, { ...s }]))
  const kazumiRepos = new Map([[OFFICIAL_KAZUMI_RULES_REPO.id, { ...OFFICIAL_KAZUMI_RULES_REPO }]])
  const userKazumiRules = new Map()

  const initialRulesResult = validateKazumiRulesImport(initialKazumiRules)
  if (initialRulesResult.ok) {
    for (const rule of initialRulesResult.rules) {
      userKazumiRules.set(rule.name.toLowerCase(), cloneJsonValue(rule))
    }
  }

  for (const src of initialAudioSources) {
    const v = validateAudioSourcePlugin(src)
    if (v.ok) audioSources.set(v.normalized.id, v.normalized)
  }
  for (const repo of initialKazumiRepos) {
    if (repo?.id && isSafeHttpsUrl(repo.repoUrl || repo.indexUrl)) {
      kazumiRepos.set(String(repo.id), { ...repo, builtin: false, enabled: repo.enabled !== false })
    }
  }

  return {
    snapshot() {
      return {
        ok: true,
        audioExecutionScope: 'registry-only',
        kazumiExecutionScope: 'rule-validation-and-registry-only',
        capabilitiesNote: 'Audio plugin entries are registry-only (no built-in search/download); Kazumi repos are rule-validation-and-registry-only (no playback).',
        audioSources: [...audioSources.values()],
        kazumiRepos: [...kazumiRepos.values()],
        videoPlatforms: VIDEO_PLATFORM_RULES.map(r => ({ id: r.id, label: r.label, hosts: [...r.hosts] })),
      }
    },
    addAudioSource(plugin) {
      const v = validateAudioSourcePlugin(plugin)
      if (!v.ok) return v
      audioSources.set(v.normalized.id, v.normalized)
      return { ok: true, source: v.normalized }
    },
    removeAudioSource(id) {
      const existing = audioSources.get(String(id || ''))
      if (!existing) return { ok: false, error: 'audio source not found', id }
      if (existing.builtin) return { ok: false, error: 'cannot delete built-in official audio source', id }
      audioSources.delete(existing.id)
      return { ok: true, id: existing.id }
    },
    addKazumiRepo({ id, name, repoUrl, indexUrl }) {
      const cleanId = String(id || '').trim()
      if (!cleanId) return { ok: false, error: 'repo id is required' }
      if (!isSafeHttpsUrl(indexUrl || repoUrl)) return { ok: false, error: 'valid https URL required' }
      const entry = {
        id: cleanId,
        name: String(name || cleanId).trim(),
        repoUrl: repoUrl ? String(repoUrl).trim() : String(indexUrl).trim(),
        indexUrl: indexUrl ? String(indexUrl).trim() : null,
        builtin: false,
        enabled: true,
      }
      kazumiRepos.set(cleanId, entry)
      return { ok: true, repo: entry }
    },
    removeKazumiRepo(id) {
      const existing = kazumiRepos.get(String(id || ''))
      if (!existing) return { ok: false, error: 'repo not found' }
      if (existing.builtin) return { ok: false, error: 'cannot delete built-in official KazumiRules repo' }
      kazumiRepos.delete(existing.id)
      return { ok: true, id: existing.id }
    },
    /**
     * Atomically import user-provided Kazumi rules.
     *
     * No existing rule is changed unless every imported rule is valid and
     * supported. Duplicate names within the import reject the whole batch.
     */
    importKazumiRules(input) {
      const validated = validateKazumiRulesImport(input)

      if (!validated.ok) {
        return {
          ok: false,
          status: validated.status,
          errors: validated.invalid,
          invalid: validated.invalid,
          unsupported: validated.unsupported,
          imported: 0,
        }
      }

      // Prepare a replacement map first. Do not mutate the live map while
      // validation or cloning is still in progress.
      const nextRules = new Map(userKazumiRules)

      for (const rule of validated.rules) {
        nextRules.set(
          rule.name.toLowerCase(),
          cloneJsonValue(rule),
        )
      }

      userKazumiRules.clear()
      for (const [key, rule] of nextRules) {
        userKazumiRules.set(key, rule)
      }

      return {
        ok: true,
        status: 'valid',
        imported: validated.rules.length,
        total: userKazumiRules.size,
      }
    },

    /**
     * Export only user-provided rules. Built-in repositories are never read.
     */
    exportKazumiRules() {
      return exportKazumiRules(userKazumiRules)
    },

    /**
     * Return a detached snapshot of user-provided rules only.
     */
    getUserKazumiRules() {
      return [...userKazumiRules.values()].map(rule => cloneJsonValue(rule))
    },
  }
}

/**
 * Safely probe metadata for a supported video link via yt-dlp (shell: false).
 * Gracefully reports missing-tool when yt-dlp is not installed on the host.
 */
export function runSafeVideoMetadataProbe({ url, timeoutMs = 15000, runner = execFile } = {}) {
  const cmd = buildSafeVideoParseCommand({ url, metadataOnly: true })
  if (!cmd.ok) return Promise.resolve({ ok: false, error: cmd.error, platform: cmd.platform })
  return new Promise(resolve => {
    runner(cmd.bin, cmd.args, { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
      if (err) {
        const missing = err.code === 'ENOENT'
        const rawStderr = String(stderr || err.stderr || '')
        const cleanLines = rawStderr
          .split(/\r?\n/)
          .map(l => l.trim().replace(/(https?:\/\/)[^\s/@]+@/gi, '$1[redacted]@'))
          .filter(Boolean)
          .slice(-3)
        const stderrTail = cleanLines.length ? cleanLines.join(' | ').slice(0, 300) : null
        resolve({
          ok: false,
          platform: cmd.platform,
          reason: missing ? 'missing-yt-dlp' : 'probe-failed',
          error: String(err.message || err),
          ...(stderrTail ? { stderrTail } : {}),
        })
        return
      }
      try {
        const info = JSON.parse(String(stdout || '{}'))
        resolve({
          ok: true,
          platform: cmd.platform,
          id: info.id || null,
          title: info.title || null,
          duration: Number.isFinite(Number(info.duration)) ? Number(info.duration) : null,
          uploader: info.uploader || null,
        })
      } catch (parseErr) {
        resolve({ ok: false, platform: cmd.platform, reason: 'invalid-json', error: String(parseErr.message || parseErr) })
      }
    })
  })
}

export function extractAudioWithYtDlp({ url, outputDir = 'auto-study-media', audioFormat = 'mp3', timeoutMs = 30000, runner = execFile } = {}) {
  const cmd = buildSafeVideoParseCommand({ url, outputDir, metadataOnly: false })
  if (!cmd.ok) return Promise.resolve({ ok: false, error: cmd.error, platform: cmd.platform })
  const safeFormat = ['mp3', 'm4a', 'wav', 'opus'].includes(String(audioFormat || '').toLowerCase()) ? String(audioFormat).toLowerCase() : 'mp3'
  const outTemplate = cmd.args[cmd.args.length - 2] || 'auto-study-media/%(id)s.%(ext)s'
  const targetUrl = cmd.args[cmd.args.length - 1]
  const audioArgs = ['--no-playlist', '-x', '--audio-format', safeFormat, '--print', 'after_move:filepath', '-o', outTemplate, targetUrl]
  return new Promise(resolvePromise => {
    runner(cmd.bin, audioArgs, { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024, windowsHide: true }, async (err, stdout) => {
      if (err) {
        resolvePromise({ ok: false, platform: cmd.platform, reason: err.code === 'ENOENT' ? 'missing-yt-dlp' : 'audio-extract-failed', error: String(err.message || err) })
        return
      }
      const printedLines = String(stdout || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
      const printedPath = printedLines.length ? printedLines[printedLines.length - 1] : ''
      const outputPath = printedPath ? resolvePath(printedPath) : null
      let exists = false
      if (outputPath) {
        try {
          await access(outputPath)
          exists = true
        } catch {}
      }
      resolvePromise({
        ok: exists,
        platform: cmd.platform,
        bin: cmd.bin,
        outputPath,
        exists,
        ...(exists ? {} : { reason: outputPath ? 'output-file-missing' : 'missing-output-path', stdout: String(stdout || '').trim().slice(0, 500) }),
      })
    })
  })
}
