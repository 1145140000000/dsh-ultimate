/**
 * tsov (The Shape of Voice) External AI DAW Bridge (`tsov-bridge.js`).
 *
 * Pure MIT, zero-coupling adapter for the optional external `luolianst/tsov`
 * service (AGPL-3.0). This module does NOT bundle, import, or copy any tsov
 * source code, binaries, or models. Integration stays strictly out-of-process:
 *   1. Local stdio MCP server (`python -m tsov.cli mcp`, read-only by default;
 *      explicit `allowWrite: true` appends `--allow-write`).
 *   2. Optional local loopback Web server health check (`http://127.0.0.1:8790`).
 *   3. Media-file handoff: tsov exports MIDI / mix WAV / stems into `mediaRoots`,
 *      where DSH handles EBU R128 loudness QA, onset cuts, and MV assembly.
 */

import { guardedFetchAdapter } from './egress-guard.js'

export const TSOV_DEFAULT_WEB_URL = 'http://127.0.0.1:8790'
export const TSOV_EXTERNAL_LICENSE = 'AGPL-3.0'
export const TSOV_LICENSE_NOTICE =
  'Optional external local service (AGPL-3.0). Do not bundle or copy tsov source code into this MIT repository.'

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]'])
const SAFE_PROJECT_NAME = /^[a-zA-Z0-9._-]+$/

function assertLoopbackUrl(rawUrl) {
  let parsed
  try {
    parsed = new URL(String(rawUrl || TSOV_DEFAULT_WEB_URL))
  } catch {
    throw new TypeError(`Invalid tsov baseUrl: ${rawUrl}`)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new TypeError(`Unsupported tsov URL protocol: ${parsed.protocol}`)
  }
  if (!LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Refusing non-loopback tsov endpoint: ${parsed.hostname}`)
  }
  return parsed
}

export function buildTsovMcpServerConfig({
  pythonPath = '.\\tsov\\.venv\\Scripts\\python.exe',
  tsovRoot = '',
  allowWrite = false,
} = {}) {
  const command = String(pythonPath || '').trim()
  if (!command || /[\r\n\0]/.test(command)) {
    throw new TypeError('tsov pythonPath must be a valid non-empty executable path')
  }
  const writeEnabled = allowWrite === true
  const args = ['-m', 'tsov.cli', 'mcp']
  if (writeEnabled) args.push('--allow-write')
  const config = {
    command,
    args,
    readOnly: !writeEnabled,
    license: TSOV_EXTERNAL_LICENSE,
    licenseNotice: TSOV_LICENSE_NOTICE,
  }
  const cwd = String(tsovRoot || '').trim()
  if (cwd) {
    if (/[\r\n\0]/.test(cwd)) throw new TypeError('tsovRoot contains invalid control characters')
    config.cwd = cwd
  }
  return { tsov: config }
}

export function buildTsovWebStartArgs({
  host = '127.0.0.1',
  port = 8790,
} = {}) {
  const safeHost = String(host || '127.0.0.1').trim()
  if (!LOOPBACK_HOSTS.has(safeHost.toLowerCase())) {
    throw new Error(`Refusing non-loopback tsov bind host: ${safeHost}`)
  }
  const safePort = Number(port)
  if (!Number.isSafeInteger(safePort) || safePort < 1 || safePort > 65535) {
    throw new RangeError(`tsov port must be an integer within [1, 65535]`)
  }
  return ['web', '--host', safeHost, '--port', String(safePort)]
}

export function resolveTsovScorePath({ tsovRoot, projectName } = {}) {
  const name = String(projectName || '').trim()
  if (!name || !SAFE_PROJECT_NAME.test(name) || name === '.' || name === '..' || name.includes('..')) {
    throw new Error(`Unsafe tsov projectName: ${projectName}`)
  }
  const root = String(tsovRoot || '').trim().replace(/[\\/]+$/, '')
  if (!root || /[\r\n\0]/.test(root)) {
    throw new TypeError('tsovRoot is required to resolve score.json')
  }
  return `${root}/output/${name}/score.json`
}

export async function probeTsovWebHealth({
  baseUrl = TSOV_DEFAULT_WEB_URL,
  timeoutMs = 2500,
  fetchImpl = null,
} = {}) {
  const url = assertLoopbackUrl(baseUrl)
  if (!fetchImpl) fetchImpl = guardedFetchAdapter({ purpose: 'tsov-health', allowPrivateNetwork: true, privateOnlyLoopback: true, allowHttp: true, maxRedirects: 0, timeoutMs: 30000, maxBodyBytes: 1024 * 1024 })
  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      reachable: false,
      status: 'unavailable-fetch',
      baseUrl: url.origin,
      externalLicense: TSOV_EXTERNAL_LICENSE,
    }
  }
  const controller = new AbortController()
  const ms = Math.max(250, Math.min(30000, Number(timeoutMs) || 2500))
  const timer = setTimeout(() => controller.abort(new Error('tsov health probe timeout')), ms)
  try {
    const res = await fetchImpl(url.origin, { method: 'GET', signal: controller.signal, redirect: 'manual' })
    const reachable = Boolean(res && res.status >= 200 && res.status < 500)
    return {
      ok: reachable,
      reachable,
      httpStatus: res?.status ?? null,
      status: reachable ? 'running' : 'unexpected-status',
      baseUrl: url.origin,
      externalLicense: TSOV_EXTERNAL_LICENSE,
      turnBasedSync: true,
    }
  } catch (err) {
    return {
      ok: false,
      reachable: false,
      status: 'skipped-unreachable',
      baseUrl: url.origin,
      error: String(err?.message || err),
      externalLicense: TSOV_EXTERNAL_LICENSE,
    }
  } finally {
    clearTimeout(timer)
  }
}
