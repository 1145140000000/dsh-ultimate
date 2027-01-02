// Orchestrator config defaults/normalize/validate (extracted from
// index.js for size budget; R15-10 trust clamps live in normalize).
export const ORCHESTRATOR_DEFAULTS = Object.freeze({
  dataRoot: '',
  chromiumPath: 'chromium',
  ffmpegPath: 'ffmpeg',
  renderLeaseMs: 90000,
  toolDispatchTimeoutMs: 1800000,
  toolDispatchMaxInputBytes: 1024 * 1024,
  externalProviderTimeoutMs: 30000,
  toolSurface: 'full',
  pipelineMode: 'guided',
  masterEnabled: true,
  upstreamAdaptersEnabled: false,
  upstreamStorageRoot: '',
  upstreamMaxDownloadBytes: 512 * 1024 * 1024,
  upstreamDownloadTimeoutMs: 120000,
  upstreamRequiredFiles: [],
})

export function normalizeOrchestratorConfig(rawValues, defaults = ORCHESTRATOR_DEFAULTS) {
  const merged = { ...defaults, ...(rawValues && typeof rawValues === 'object' ? rawValues : {}) }
  const posNum = (v, fb) => (Number.isFinite(v) && v > 0 ? v : fb)
  const str = (v, fb) => (typeof v === 'string' && v.trim() ? v.trim() : fb)
  merged.dataRoot = typeof merged.dataRoot === 'string' ? merged.dataRoot : defaults.dataRoot
  // R15-10: poisoned config must not widen trust (exe paths, bind host).
  const exePath = (v, fb) => { const t = str(v, fb); return /[\u0000-\u001f\u007f;|&$`"'<>]/.test(t) ? fb : t }
  merged.chromiumPath = exePath(merged.chromiumPath, defaults.chromiumPath)
  merged.ffmpegPath = exePath(merged.ffmpegPath, defaults.ffmpegPath)
  const loopbackHost = h => ['127.0.0.1', 'localhost', '::1', '[::1]'].includes(String(h || '').trim().toLowerCase())
  merged.webUiHost = loopbackHost(merged.webUiHost) ? String(merged.webUiHost).trim() : '127.0.0.1'
  merged.renderLeaseMs = posNum(merged.renderLeaseMs, defaults.renderLeaseMs)
  merged.toolDispatchTimeoutMs = posNum(merged.toolDispatchTimeoutMs, defaults.toolDispatchTimeoutMs)
  merged.toolDispatchMaxInputBytes = posNum(merged.toolDispatchMaxInputBytes, defaults.toolDispatchMaxInputBytes)
  merged.externalProviderTimeoutMs = posNum(merged.externalProviderTimeoutMs, defaults.externalProviderTimeoutMs)
  merged.toolSurface = merged.toolSurface === 'compact' ? 'compact' : 'full'
  merged.pipelineMode = merged.pipelineMode === 'studio' ? 'studio' : 'guided'
  merged.masterEnabled = merged.masterEnabled !== false
  merged.upstreamAdaptersEnabled = merged.upstreamAdaptersEnabled === true
  merged.upstreamStorageRoot = typeof merged.upstreamStorageRoot === 'string'
    ? merged.upstreamStorageRoot.trim()
    : defaults.upstreamStorageRoot
  merged.upstreamMaxDownloadBytes = posNum(
    merged.upstreamMaxDownloadBytes,
    defaults.upstreamMaxDownloadBytes,
  )
  merged.upstreamDownloadTimeoutMs = posNum(
    merged.upstreamDownloadTimeoutMs,
    defaults.upstreamDownloadTimeoutMs,
  )
  merged.upstreamRequiredFiles = Array.isArray(merged.upstreamRequiredFiles)
    ? merged.upstreamRequiredFiles
        .filter((value) => typeof value === 'string' && value.trim())
        .map((value) => value.trim())
        .slice(0, 100)
    : []
  // Round19: operator-provisioned delegation policy; absent/invalid = human-only approval.
  const dp = merged.delegatedApprovalPolicy
  merged.delegatedApprovalPolicy = (dp && typeof dp === 'object' && dp.enabled === true) ? {
    enabled: true,
    projectIds: Array.isArray(dp.projectIds) ? dp.projectIds.filter(x => typeof x === 'string').slice(0, 64) : [],
    rendererIds: Array.isArray(dp.rendererIds) ? dp.rendererIds.filter(x => typeof x === 'string').slice(0, 16) : [],
    maxDurationSec: posNum(dp.maxDurationSec, 30), maxWidth: posNum(dp.maxWidth, 1920), maxHeight: posNum(dp.maxHeight, 1080),
    expiresAt: Number.isFinite(dp.expiresAt) ? dp.expiresAt : null, version: Number.isFinite(dp.version) ? dp.version : 1,
  } : null
  const mr = Array.isArray(merged.mediaRoots) ? merged.mediaRoots : (Array.isArray(merged.media?.mediaRoots) ? merged.media.mediaRoots : defaults.mediaRoots)
  if (Array.isArray(mr)) merged.mediaRoots = [...mr]
  if (merged.media?.ffmpegPath) merged.ffmpegPath = str(merged.media.ffmpegPath, merged.ffmpegPath)
  if (merged.media?.ffprobePath) merged.ffprobePath = str(merged.media.ffprobePath, merged.ffprobePath)
  return merged
}

export function validateOrchestratorConfig(merged, rawValues) {
  for (const key of ['renderLeaseMs', 'toolDispatchTimeoutMs', 'toolDispatchMaxInputBytes', 'externalProviderTimeoutMs']) {
    if (key in rawValues && rawValues[key] !== undefined && (!Number.isFinite(rawValues[key]) || rawValues[key] <= 0)) {
      return { ok: false, error: new TypeError(`invalid positive number for ${key}`) }
    }
  }
  if ('masterEnabled' in rawValues && rawValues.masterEnabled !== undefined && typeof rawValues.masterEnabled !== 'boolean') {
    return { ok: false, error: new TypeError('invalid boolean for masterEnabled') }
  }
  return { ok: true, value: merged }
}

