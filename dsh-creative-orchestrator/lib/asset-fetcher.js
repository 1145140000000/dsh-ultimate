/**
 * Safe Public Asset Fetcher (`creative_asset_fetch_to_media`).
 *
 * Bridges web research and local video composition: downloads verified public
 * image/map/audio/video URLs into `mediaRoots` with:
 * - Per-hop manual redirect validation
 * - DNS-pinned connection (eliminates DNS Rebinding TOCTOU window)
 * - IPv4/IPv6/IPv4-mapped-IPv6 private/loopback/link-local blocking
 * - Streaming byte-limit enforcement
 * - Atomic temp-file (`wx`) + symlink guard + rename commit
 */

import { createHash, randomBytes } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import { lstat, mkdir, realpath, rename, unlink, writeFile } from 'node:fs/promises'
import http from 'node:http'
import https from 'node:https'
import { isIP } from 'node:net'
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path'

const ALLOWED_MIME_PREFIXES = ['image/', 'audio/', 'video/mp4', 'video/webm']
const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'image/gif': '.gif',
  'audio/mpeg': '.mp3',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
}
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308])

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

function isProxyFakeIpv4(ip) {
  const m = String(ip || '').match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!m) return false
  const [a, b, c, d] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])]
  if ([a, b, c, d].some(n => !Number.isInteger(n) || n < 0 || n > 255)) return false
  // RFC 2544 / 6890 benchmarking/fake-ip range 198.18.0.0/15 (commonly used by Clash/Sing-box FakeIP)
  return a === 198 && (b === 18 || b === 19)
}

function isBlockedIpv4(ip, { allowProxyFakeIp = false } = {}) {
  const m = String(ip || '').match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!m) return false
  const [a, b, c, d] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])]
  if ([a, b, c, d].some(n => !Number.isInteger(n) || n < 0 || n > 255)) return true
  if (a === 127 || a === 10 || a === 0) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  if (a === 198 && (b === 18 || b === 19)) return !allowProxyFakeIp
  if (a >= 224) return true
  return false
}

export function isBlockedIpAddress(rawIp, options = {}) {
  const allowProxyFakeIp = Boolean(options?.allowProxyFakeIp)
  const ip = String(rawIp || '').toLowerCase().replace(/^\[|\]$/g, '').split('%')[0]
  if (!ip) return true
  const ver = isIP(ip)
  if (ver === 4) return isBlockedIpv4(ip, { allowProxyFakeIp })
  if (ver === 6) {
    if (ip === '::' || ip === '::1') return true
    if (ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80') || ip.startsWith('ff')) return true
    if (ip.startsWith('::ffff:')) {
      const tail = ip.slice(7)
      if (isIP(tail) === 4) return isBlockedIpv4(tail, { allowProxyFakeIp })
      const hexParts = tail.split(':')
      if (hexParts.length === 2) {
        const hi = parseInt(hexParts[0], 16)
        const lo = parseInt(hexParts[1], 16)
        if (Number.isFinite(hi) && Number.isFinite(lo)) {
          const v4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`
          return isBlockedIpv4(v4, { allowProxyFakeIp })
        }
      }
      return true
    }
    return false
  }
  return false
}

function isBlockedHostname(hostname, options = {}) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '')
  if (!h || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true
  if (isIP(h)) return isBlockedIpAddress(h, options)
  return false
}

async function validateAndPinPublicUrl(rawUrl, { lookupFn, enforceDns, allowProxyFakeIp = false }) {
  let parsed
  try {
    parsed = new URL(String(rawUrl || '').trim())
  } catch {
    throw new Error('invalid asset URL')
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('only http:// and https:// URLs are permitted')
  }
  const ipOpts = { allowProxyFakeIp: Boolean(allowProxyFakeIp) }
  if (isBlockedHostname(parsed.hostname, ipOpts)) {
    throw new Error(`blocked private or loopback host: ${parsed.hostname}`)
  }
  const cleanHost = parsed.hostname.replace(/^\[|\]$/g, '')
  let pinned = null
  if (isIP(cleanHost)) {
    pinned = { address: cleanHost, family: isIP(cleanHost) }
  } else if (enforceDns && typeof lookupFn === 'function') {
    let records = []
    try {
      records = await lookupFn(cleanHost, { all: true })
    } catch (err) {
      throw new Error(`DNS resolution failed for ${cleanHost}: ${err.message}`)
    }
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error(`DNS resolution returned no records for ${cleanHost}`)
    }
    for (const rec of records) {
      if (isBlockedIpAddress(rec?.address, ipOpts)) {
        throw new Error(`blocked private or loopback resolved IP (${rec?.address}) for host: ${cleanHost}`)
      }
    }
    const chosen = records.find(r => !isProxyFakeIpv4(r?.address)) || records[0]
    pinned = { address: chosen.address, family: chosen.family || isIP(chosen.address) || 4 }
  }
  return { parsed, pinned }
}

function pinnedHttpFetch(parsedUrl, pinned, timeoutMs) {
  return new Promise((resolveReq, rejectReq) => {
    const mod = parsedUrl.protocol === 'https:' ? https : http
    const req = mod.request(
      parsedUrl,
      {
        method: 'GET',
        timeout: timeoutMs,
        headers: { 'user-agent': 'DSH-Ultimate-AssetFetcher/3.0' },
        ...(pinned ? { lookup: (_host, _opts, cb) => cb(null, pinned.address, pinned.family) } : {}),
      },
      (res) => {
        resolveReq({
          status: res.statusCode || 500,
          ok: (res.statusCode || 500) >= 200 && (res.statusCode || 500) < 300,
          headers: { get: (k) => res.headers[String(k).toLowerCase()] ?? null },
          nodeStream: res,
        })
      },
    )
    req.on('timeout', () => { req.destroy(new Error('asset fetch timed out')) })
    req.on('error', rejectReq)
    req.end()
  })
}

async function readResponseWithLimit(res, maxBytes) {
  const declared = Number(res.headers?.get?.('content-length'))
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new Error(`fetched asset (${declared} bytes) exceeds limit (${maxBytes} bytes)`)
  }
  if (res.nodeStream) {
    const chunks = []
    let total = 0
    for await (const rawChunk of res.nodeStream) {
      const chunk = Buffer.from(rawChunk)
      total += chunk.length
      if (total > maxBytes) {
        res.nodeStream.destroy()
        throw new Error(`fetched asset (> ${maxBytes} bytes) exceeds limit (${maxBytes} bytes)`)
      }
      chunks.push(chunk)
    }
    return Buffer.concat(chunks, total)
  }
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader()
    const chunks = []
    let total = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = Buffer.from(value)
      total += chunk.length
      if (total > maxBytes) {
        try { await reader.cancel() } catch {}
        throw new Error(`fetched asset (> ${maxBytes} bytes) exceeds limit (${maxBytes} bytes)`)
      }
      chunks.push(chunk)
    }
    return Buffer.concat(chunks, total)
  }
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length > maxBytes) {
    throw new Error(`fetched asset (${buf.length} bytes) exceeds limit (${maxBytes} bytes)`)
  }
  return buf
}

export async function fetchPublicAssetToMediaRoot({
  url,
  filename = null,
  outputDir = null,
  allowedRoots = [],
  maxBytes = 10 * 1024 * 1024,
  returnDataUri = true,
  timeoutMs = 20000,
  maxRedirects = 5,
  allowProxyFakeIp = false,
} = {}) {
  // R14-03: no production transport injection seam. Transport is always
  // the DNS-pinned internal fetch; DNS enforcement is unconditional.
  const lookupFn = lookup
  const enforceDns = true
  const fakeIpEnabled = Boolean(allowProxyFakeIp)
  // Hostname/scheme validation first (no DNS, no connection), then
  // mediaRoots containment, then unconditional DNS pinning before mkdir.
  await validateAndPinPublicUrl(url, { lookupFn, enforceDns: false, allowProxyFakeIp: fakeIpEnabled })

  const roots = Array.isArray(allowedRoots) ? allowedRoots.filter(Boolean) : []
  if (!roots.length) {
    throw new Error('mediaRoots must be configured before fetching assets')
  }
  const canonRoots = await Promise.all(roots.map(r => realpath(resolve(r)).catch(() => null)))
  const validRoot = canonRoots.find(Boolean)
  if (!validRoot) {
    throw new Error('no accessible directory found in configured mediaRoots')
  }

  const rawOutDir = outputDir ? String(outputDir) : ''
  if (rawOutDir.includes('\0')) {
    throw new Error('outputDir must not contain null bytes')
  }
  const resolvedRoots = roots.map(r => resolve(r))
  const targetDir = rawOutDir ? resolve(rawOutDir) : join(validRoot, 'fetched-assets')
  if (!canonRoots.some(r => r && inside(r, targetDir)) && !resolvedRoots.some(r => inside(r, targetDir))) {
    throw new Error(`outputDir escapes configured mediaRoots: ${targetDir}`)
  }
  let { parsed: currentUrl, pinned } = await validateAndPinPublicUrl(url, { lookupFn, enforceDns, allowProxyFakeIp: fakeIpEnabled })
  await mkdir(targetDir, { recursive: true })
  const canonDir = await realpath(targetDir)
  if (!canonRoots.some(r => r && inside(r, canonDir))) {
    throw new Error(`outputDir escapes configured mediaRoots: ${targetDir}`)
  }

  const boundedTimeout = Math.max(2000, Math.min(60000, Number.isFinite(Number(timeoutMs)) ? Number(timeoutMs) : 20000))
  const redirectCap = Math.max(0, Math.min(10, Number.isFinite(Number(maxRedirects)) ? Math.trunc(Number(maxRedirects)) : 5))
  const boundedMaxBytes = Math.max(1, Math.min(200 * 1024 * 1024, Number.isFinite(Number(maxBytes)) ? Math.trunc(Number(maxBytes)) : 10 * 1024 * 1024))
  let res = null
  for (let hop = 0; hop <= redirectCap; hop++) {
    res = await pinnedHttpFetch(currentUrl, pinned, boundedTimeout)
    if (REDIRECT_STATUSES.has(res.status)) {
      res.nodeStream?.resume?.()
      const location = res.headers?.get?.('location')
      if (!location) {
        throw new Error(`HTTP ${res.status} redirect missing Location header from ${currentUrl.hostname}`)
      }
      if (hop === redirectCap) {
        throw new Error(`too many redirects (>${redirectCap}) fetching asset`)
      }
      const nextRaw = new URL(location, currentUrl).toString()
      const next = await validateAndPinPublicUrl(nextRaw, { lookupFn, enforceDns, allowProxyFakeIp: fakeIpEnabled })
      currentUrl = next.parsed
      pinned = next.pinned
      continue
    }
    break
  }

  if (!res || !res.ok) {
    res?.nodeStream?.resume?.()
    throw new Error(`HTTP ${res?.status ?? 'ERR'} fetching asset from ${currentUrl.hostname}`)
  }
  const rawCt = String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
  if (rawCt && !ALLOWED_MIME_PREFIXES.some(p => rawCt.startsWith(p))) {
    res?.nodeStream?.destroy?.()
    throw new Error(`unsupported asset content-type: ${rawCt}`)
  }

  const buf = await readResponseWithLimit(res, boundedMaxBytes)
  if (buf.length < 1) throw new Error('fetched asset is empty')

  const sha256 = createHash('sha256').update(buf).digest('hex')
  const inferredExt = MIME_TO_EXT[rawCt] || extname(currentUrl.pathname) || '.bin'
  const rawName = String(filename || `asset-${sha256.slice(0, 12)}${inferredExt}`).replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+$/, `asset-${sha256.slice(0, 12)}`)
  const safeName = (rawName === '' || rawName === '.' || rawName === '..')
    ? `asset-${sha256.slice(0, 12)}${inferredExt}`
    : (extname(rawName) ? rawName : `${rawName}${inferredExt}`)
  const filePath = join(canonDir, safeName)

  // Guard against pre-existing symlink and write atomically via unique wx temp file
  try {
    const existing = await lstat(filePath)
    if (existing.isSymbolicLink()) throw new Error(`refusing to overwrite symbolic link: ${filePath}`)
  } catch (err) {
    if (err?.code !== 'ENOENT') throw err
  }
  const tmpFile = join(canonDir, `.tmp-${randomBytes(8).toString('hex')}-${safeName}`)
  await writeFile(tmpFile, buf, { flag: 'wx', mode: 0o644 })
  try {
    await rename(tmpFile, filePath)
  } catch (err) {
    await unlink(tmpFile).catch(() => {})
    throw err
  }

  const mimeType = rawCt || 'application/octet-stream'
  const canEmbed = Boolean(returnDataUri) && mimeType.startsWith('image/') && buf.length <= 1536 * 1024
  return {
    ok: true,
    url: currentUrl.toString(),
    pinnedIp: pinned?.address || null,
    filePath,
    mimeType,
    bytes: buf.length,
    sha256,
    imageDataUri: canEmbed ? `data:${mimeType};base64,${buf.toString('base64')}` : null,
  }
}
