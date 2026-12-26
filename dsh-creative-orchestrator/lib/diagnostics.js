import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { access, stat } from 'node:fs/promises'
import { constants as fsConstants } from 'node:fs'
import { isAbsolute } from 'node:path'
import { resolveChromiumExecutable } from './chromium-discovery.js'
import { inspectHostLlm } from './host-llm-contract.js'
const execFileAsync = promisify(execFile)

const RENDERER_BINARY_IDENTITY_RE = /chromium|chrome|playwright|electron|brave|edge|firefox|headless/i

async function probe(binary, args = ['-version'], timeout = 4000) {
  try {
    const result = await execFileAsync(binary, args, { timeout, windowsHide: true, maxBuffer: 64 * 1024 })
    return { available: true, version: String(result.stdout || result.stderr || '').split(/\r?\n/)[0].slice(0, 240) }
  } catch (error) {
    return { available: false, reason: error.code === 'ENOENT' ? 'not-found' : error.killed ? 'timeout' : `exit-${error.code ?? 'error'}` }
  }
}

export async function diagnoseEnvironment(config = {}, ctx = {}, options = {}) {
  const verifyHandshake = Boolean(options?.verifyHandshake || config?.verifyHandshake)
  const ffmpegPath = config.ffmpegPath || 'ffmpeg'
  const ffprobePath = config.ffprobePath || 'ffprobe'
  const [ffmpeg, ffprobe] = await Promise.all([probe(ffmpegPath), probe(ffprobePath)])
  const chromiumBin = config.chromiumPath || resolveChromiumExecutable() || null
  const chromium = chromiumBin ? { available: true, path: chromiumBin } : { available: false, reason: 'not-found' }
  const roots = []
  for (const value of Array.isArray(config.mediaRoots) ? config.mediaRoots : []) {
    if (typeof value !== 'string' || !isAbsolute(value)) { roots.push({ path: String(value), valid: false, reason: 'absolute-path-required' }); continue }
    try { await access(value); const info = await stat(value); roots.push({ path: value, valid: info.isDirectory(), reason: info.isDirectory() ? null : 'not-a-directory' }) }
    catch (error) { roots.push({ path: value, valid: false, reason: error.code === 'ENOENT' ? 'not-found' : 'not-accessible' }) }
  }
  const hostLlm = inspectHostLlm(ctx)
  const llm = hostLlm.available
  const llmStatus = hostLlm.status
  const roles = config?.routing?.roles && typeof config.routing.roles === 'object' && !Array.isArray(config.routing.roles) ? config.routing.roles : {}
  const roleNames = ['director', 'planner', 'reviewer', 'vision', 'audio']
  const roleRouting = roleNames.map(role => {
    const route = roles[role] && typeof roles[role] === 'object' ? roles[role] : null
    const providerConfigured = typeof route?.provider === 'string' && route.provider.trim().length > 0
    const modelConfigured = typeof route?.model === 'string' && route.model.trim().length > 0
    return { role, configured: Boolean(providerConfigured && modelConfigured), providerConfigured, modelConfigured, status: providerConfigured && modelConfigured ? 'configured-not-probed' : 'not-configured' }
  })

  // Strict renderer adapter verification (phase34 + phase35 optional CDP handshake):
  // - Empty object or missing executablePath is NOT ready.
  // - executablePath must be executable (X_OK) AND pass --version identity check.
  // - When verifyHandshake=true, performs a real CDP renderFrame(0) handshake so
  //   fake shell scripts echoing "Chromium 120.0" on --version cannot pass.
  let rendererReady = false
  let rendererStatus = chromiumBin ? 'binary-detected-not-configured' : 'not-configured'
  let executableVersion = null
  let handshakeVerified = false
  let handshakeError = null
  const adapterObj = config.rendererAdapter && typeof config.rendererAdapter === 'object' && !Array.isArray(config.rendererAdapter)
    ? config.rendererAdapter
    : null
  const adapterExec = adapterObj && typeof adapterObj.executablePath === 'string' ? adapterObj.executablePath.trim() : ''
  if (config.rendererAdapter) {
    if (!adapterExec) {
      rendererReady = false
      rendererStatus = 'missing-executable-path'
    } else {
      try {
        await access(adapterExec, fsConstants.X_OK)
        const ver = await probe(adapterExec, ['--version'], 4000)
        if (!ver.available) {
          rendererReady = false
          rendererStatus = 'binary-version-probe-failed'
        } else if (!RENDERER_BINARY_IDENTITY_RE.test(ver.version || '')) {
          rendererReady = false
          rendererStatus = 'binary-identity-mismatch'
          executableVersion = ver.version || ''
        } else {
          executableVersion = ver.version
          if (verifyHandshake) {
            try {
              const { createChromiumWebGLRendererAdapter } = await import('./chromium-webgl-renderer.js')
              const adapter = createChromiumWebGLRendererAdapter({ chromiumPath: adapterExec, cdpTimeoutMs: 8000, captureTimeoutMs: 8000 })
              const probeFrame = await adapter.renderFrame(0, {
                project: { width: 64, height: 64, fps: 10, durationFrames: 10, html: '<!doctype html><html><body><script>window.renderFrame=()=>({ok:true})</script></body></html>' },
                fps: 10,
              })
              if (probeFrame && Buffer.isBuffer(probeFrame.data) && probeFrame.data.length > 0) {
                rendererReady = true
                handshakeVerified = true
                rendererStatus = 'cdp-handshake-verified'
              } else {
                rendererReady = false
                handshakeVerified = false
                rendererStatus = 'cdp-handshake-failed'
                handshakeError = 'empty-handshake-frame'
              }
            } catch (err) {
              rendererReady = false
              handshakeVerified = false
              rendererStatus = 'cdp-handshake-failed'
              handshakeError = String(err?.message || err).slice(0, 180)
            }
          } else {
            rendererReady = true
            rendererStatus = 'executable-verified'
          }
        }
      } catch {
        rendererReady = false
        rendererStatus = 'binary-not-executable'
      }
    }
  }
  const verificationLevel = handshakeVerified
    ? 'cdp-handshake-verified'
    : (rendererStatus === 'executable-verified' ? 'binary-identity-only' : 'unverified')
  const renderer = {
    configured: Boolean(config.rendererAdapter),
    executableVerified: rendererStatus === 'executable-verified' || rendererStatus === 'cdp-handshake-verified',
    executableVersion,
    verificationLevel,
    handshakeRequested: verifyHandshake,
    handshakeVerified,
    ...(handshakeError ? { handshakeError } : {}),
    detectedBinary: chromiumBin,
    status: rendererStatus,
    note: verifyHandshake
      ? 'Real CDP handshake executed via createChromiumWebGLRendererAdapter.renderFrame(0).'
      : 'Executable identity checked via --version; pass verifyHandshake=true for live CDP handshake.',
  }
  const checks = [
    { id: 'ffmpeg', ok: ffmpeg.available, requiredFor: 'video-render-and-filter-pipeline' },
    { id: 'ffprobe', ok: ffprobe.available, requiredFor: 'media-inspection' },
    { id: 'host-llm-stream', ok: llm, status: llmStatus, verificationLevel: hostLlm.verificationLevel, mode: hostLlm.mode, requiredFor: 'AI-director-and-model-calls' },
    { id: 'media-roots', ok: roots.length > 0 && roots.every(x => x.valid), requiredFor: 'local-media-inspection' },
    { id: 'renderer-adapter-config', ok: rendererReady, requiredFor: 'browser-or-native-video-render-execution', status: renderer.status },
  ]
  return {
    ready: checks.filter(x => x.ok).length,
    total: checks.length,
    checks,
    binaries: { ffmpeg, ffprobe, chromium },
    hostLlm,
    mediaRoots: roots,
    rendererAdapter: renderer,
    roleRouting,
    routingSummary: { configured: roleRouting.filter(x => x.configured).length, total: roleRouting.length, liveConnectivityTested: false },
    statusSemantics: { available: 'binary or host interface was actually detected', configured: 'non-secret configuration fields are present; no connectivity is implied', verified: 'requires an explicit adapter health check or successful operation' },
    credentialPolicy: 'Provider credentials remain owned by the DSH host; this diagnostic never reads or exports them. It reports only whether non-secret provider/model route fields are present.'
  }
}
