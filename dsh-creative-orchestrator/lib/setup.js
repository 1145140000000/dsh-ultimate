const clone = value => JSON.parse(JSON.stringify(value))

export const SETUP_PROFILES = Object.freeze({
  quick: {
    id: 'quick', name: '快速启动', description: '低配置、低等待，适合快速验证想法。',
    execution: { pollIntervalMs: 500, leaseMs: 30000, maxConcurrentTasks: 1, retryPolicy: 'manual', mode: 'copilot', autopilot: { enabled: false, allowedSideEffects: ['none'], maxRiskLevel: 'low', allowedCapabilities: [] } },
    production: { defaultFps: 30, defaultResolution: '1920x1080', renderChunkSeconds: 8, deterministic: true },
    quality: { mode: 'essential', failOnIncomplete: false, requireEvidence: true },
    routing: { strategy: 'latency', fallbackEnabled: true },
  },
  balanced: {
    id: 'balanced', name: '均衡创作', description: '质量、速度和资源占用平衡，推荐默认使用。',
    execution: { pollIntervalMs: 1000, leaseMs: 60000, maxConcurrentTasks: 2, retryPolicy: 'safe-only', mode: 'copilot', autopilot: { enabled: false, allowedSideEffects: ['none'], maxRiskLevel: 'low', allowedCapabilities: [] } },
    production: { defaultFps: 30, defaultResolution: '1920x1080', renderChunkSeconds: 12, deterministic: true },
    quality: { mode: 'standard', failOnIncomplete: false, requireEvidence: true },
    routing: { strategy: 'balanced', fallbackEnabled: true },
  },
  studio: {
    id: 'studio', name: '专业工作室', description: '偏重质量与可控性，适合长视频和正式交付。',
    execution: { pollIntervalMs: 1500, leaseMs: 120000, maxConcurrentTasks: 1, retryPolicy: 'manual', mode: 'copilot', autopilot: { enabled: false, allowedSideEffects: ['none'], maxRiskLevel: 'low', allowedCapabilities: [] } },
    production: { defaultFps: 30, defaultResolution: '3840x2160', renderChunkSeconds: 6, deterministic: true },
    quality: { mode: 'strict', failOnIncomplete: true, requireEvidence: true },
    routing: { strategy: 'quality', fallbackEnabled: false },
  },
})

const ALLOWED = {
  execution: new Set(['pollIntervalMs','leaseMs','maxConcurrentTasks','retryPolicy','mode','autopilot']),
  production: new Set(['defaultFps','defaultResolution','renderChunkSeconds','deterministic']),
  quality: new Set(['mode','failOnIncomplete','requireEvidence']),
  routing: new Set(['strategy','fallbackEnabled','roles']),
  media: new Set(['mediaRoots','ffmpegPath','ffprobePath','dataRoot']),
  deepseekWeb: new Set(['deepseekWebEnabled','deepseekSecretRef','deepseekWebTimeoutMs']),
}
const enumValues = {
  'execution.retryPolicy': ['manual','safe-only','always-idempotent'],
  'execution.mode': ['manual','copilot','autopilot'],
  'quality.mode': ['essential','standard','strict'],
  'routing.strategy': ['latency','balanced','quality','cost','manual'],
}

export function normalizeSetup(profile = 'balanced', overrides = {}) {
  const base = SETUP_PROFILES[profile]
  if (!base && profile !== 'custom') throw new Error(`unknown setup profile: ${profile}`)
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) throw new Error('overrides must be an object')
  const result = { ...clone(base || SETUP_PROFILES.balanced), id: profile }
  const TOP_MEDIA_KEYS = new Set(['mediaRoots', 'ffmpegPath', 'ffprobePath', 'dataRoot'])
  const TOP_DW_KEYS = new Set(['deepseekWebEnabled', 'deepseekSecretRef', 'deepseekWebTimeoutMs'])
  const normalizedOverrides = { ...overrides }
  for (const k of Object.keys(normalizedOverrides)) {
    if (TOP_MEDIA_KEYS.has(k)) {
      normalizedOverrides.media = { ...(normalizedOverrides.media || {}), [k]: normalizedOverrides[k] }
      delete normalizedOverrides[k]
    } else if (TOP_DW_KEYS.has(k)) {
      normalizedOverrides.deepseekWeb = { ...(normalizedOverrides.deepseekWeb || {}), [k]: normalizedOverrides[k] }
      delete normalizedOverrides[k]
    }
  }
  for (const [section, values] of Object.entries(normalizedOverrides)) {
    if (!ALLOWED[section] || !values || typeof values !== 'object' || Array.isArray(values)) throw new Error(`unsupported setup section: ${section}`)
    for (const [key, value] of Object.entries(values)) {
      if (!ALLOWED[section].has(key)) throw new Error(`unsupported setup option: ${section}.${key}`)
      const path = `${section}.${key}`
      if (enumValues[path] && !enumValues[path].includes(value)) throw new Error(`invalid value for ${path}`)
      if (['pollIntervalMs','leaseMs','maxConcurrentTasks','defaultFps','renderChunkSeconds'].includes(key)) {
        if (!Number.isFinite(value) || value <= 0) throw new Error(`${path} must be a positive number`)
      }
      if (['deterministic','failOnIncomplete','requireEvidence','fallbackEnabled'].includes(key) && typeof value !== 'boolean') throw new Error(`${path} must be boolean`)
      if (key === 'mediaRoots' && (!Array.isArray(value) || value.some(x => typeof x !== 'string' || !x.trim()))) throw new Error('media.mediaRoots must be an array of non-empty directory paths')
      if (key === 'defaultResolution' && (typeof value !== 'string' || !/^\d{3,5}x\d{3,5}$/.test(value))) throw new Error('production.defaultResolution must look like 1920x1080')
      if (key === 'autopilot') {
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('execution.autopilot must be an object')
        for (const field of Object.keys(value)) if (!['enabled','allowedSideEffects','maxRiskLevel','allowedCapabilities'].includes(field)) throw new Error('unsupported execution.autopilot field: ' + field)
        if (value.enabled !== undefined && typeof value.enabled !== 'boolean') throw new Error('execution.autopilot.enabled must be boolean')
        if (value.allowedSideEffects !== undefined && (!Array.isArray(value.allowedSideEffects) || value.allowedSideEffects.some(x => !['none','filesystem','network','external'].includes(x)))) throw new Error('execution.autopilot.allowedSideEffects contains an invalid value')
        if (value.maxRiskLevel !== undefined && !['low','medium','high','critical'].includes(value.maxRiskLevel)) throw new Error('execution.autopilot.maxRiskLevel is invalid')
        if (value.allowedCapabilities !== undefined && (!Array.isArray(value.allowedCapabilities) || value.allowedCapabilities.length > 64 || value.allowedCapabilities.some(x => typeof x !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,95}$/.test(x)))) throw new Error('execution.autopilot.allowedCapabilities is invalid')
        result[section][key] = clone({ ...result[section][key], ...value })
        continue
      }
      if (key === 'roles') {
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('routing.roles must be an object')
        for (const [role, route] of Object.entries(value)) {
          if (!/^[a-z][a-z0-9_-]{0,31}$/.test(role) || !route || typeof route !== 'object' || Array.isArray(route)) throw new Error(`invalid routing role: ${role}`)
          for (const field of Object.keys(route)) if (!['provider','model'].includes(field)) throw new Error(`unsupported route field: ${role}.${field}`)
          for (const field of ['provider','model']) if (route[field] !== undefined && (typeof route[field] !== 'string' || route[field].length > 160)) throw new Error(`invalid route ${role}.${field}`)
        }
      }
      if (!result[section]) result[section] = {}
      result[section][key] = clone(value)
    }
  }
  if (result.media?.mediaRoots) result.mediaRoots = clone(result.media.mediaRoots)
  if (result.deepseekWeb?.deepseekWebEnabled !== undefined) result.deepseekWebEnabled = result.deepseekWeb.deepseekWebEnabled
  if (result.deepseekWeb?.deepseekSecretRef !== undefined) result.deepseekSecretRef = result.deepseekWeb.deepseekSecretRef
  if (result.deepseekWeb?.deepseekWebTimeoutMs !== undefined) result.deepseekWebTimeoutMs = result.deepseekWeb.deepseekWebTimeoutMs
  return result
}

export function setupStatus(settings = null, extra = {}) {
  return {
    configured: Boolean(settings),
    activeProfile: settings?.id || null,
    mediaRoots: Array.isArray(settings?.mediaRoots) ? settings.mediaRoots : (Array.isArray(settings?.media?.mediaRoots) ? settings.media.mediaRoots : []),
    settings: settings ? { id: settings.id || null, execution: settings.execution || null, production: settings.production || null, quality: settings.quality || null, routing: settings.routing || null, media: settings.media || { mediaRoots: settings.mediaRoots || [] } } : null,
    profiles: Object.values(SETUP_PROFILES).map(({id,name,description}) => ({id,name,description})),
    capabilities: {
      taskPersistence: true,
      workerRuntime: true,
      mediaInspection: true,
      modelCredentials: 'provided by host; never stored by setup profiles',
      executionModes: 'manual disables Worker execution; copilot gates risky steps; autopilot runs only within explicit side-effect, risk and capability grants',
      autopilotDefault: 'disabled; enabling it requires explicit allowed side effects, maximum risk and capability grants',
      taskConcurrency: 'maxConcurrentTasks is a saved policy hint; a process supervisor is not yet installed',
      retryPolicy: 'retryPolicy is saved as policy metadata; external side-effect retries still require explicit executor approval',
      renderer: 'requires an explicitly configured renderer adapter',
      visualSemanticReview: 'requires an explicitly configured vision adapter',
    },
    nextSteps: settings ? ['配置模型角色路由','确认媒体目录白名单','接入并验证渲染器'] : ['选择快速启动/均衡创作/专业工作室','按需覆盖高级参数','配置模型角色路由和媒体目录'],
    ...(extra && extra.toolRegistration ? { toolRegistration: extra.toolRegistration } : {}),
    ...(extra && extra.webUi ? { webUi: extra.webUi } : {}),
  }
}

export function applyHostIntegrationDefaults({ config = {}, mediaRoots = [], chromiumPath = null, rendererAdapter = null } = {}) {
  const validRoots = Array.isArray(mediaRoots) ? mediaRoots.filter(r => typeof r === 'string' && r.trim()) : []
  const next = { ...config }
  const applied = []
  if (validRoots.length > 0 && (!Array.isArray(next.mediaRoots) || next.mediaRoots.length === 0)) {
    next.mediaRoots = [...validRoots]
    applied.push('mediaRoots')
  }
  const detectedBin = rendererAdapter || (chromiumPath ? { id: 'chromium-webgl', executablePath: chromiumPath } : null)
  if (detectedBin && !next.rendererAdapter) {
    next.rendererAdapter = detectedBin
    applied.push('rendererAdapter')
  }
  return { config: next, applied }
}
