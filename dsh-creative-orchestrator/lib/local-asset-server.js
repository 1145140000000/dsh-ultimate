/**
 * Local Ephemeral Static Asset Server for Chromium Renderer (DSH 3.0 Unbound).
 *
 * Serves `node_modules/`, `assets/`, and authorized `mediaRoots/` over
 * `http://127.0.0.1:<port>/t/<sessionToken>/...` with:
 * - Per-session 48-char random token auth + optional TTL/revocation
 * - True streaming (`createReadStream`) with HTTP `Range` / `206 Partial Content` & `HEAD`
 * - Strict `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, and CSP
 * - Zero wildcard CORS (`Access-Control-Allow-Origin: *` removed)
 */

import { randomBytes, timingSafeEqual } from 'node:crypto'
import { createReadStream } from 'node:fs'
import http from 'node:http'
import { lstat, realpath } from 'node:fs/promises'
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path'

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
}

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

function safeTokenMatch(expected, candidate) {
  if (typeof candidate !== 'string' || !candidate) return false
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(candidate, 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

function parseByteRange(rangeHeader, totalSize) {
  if (typeof rangeHeader !== 'string' || !rangeHeader.startsWith('bytes=')) return null
  const spec = rangeHeader.slice(6).split(',')[0].trim()
  const dash = spec.indexOf('-')
  if (dash < 0) return { invalid: true }
  const left = spec.slice(0, dash).trim()
  const right = spec.slice(dash + 1).trim()
  let start
  let end
  if (left === '' && right !== '') {
    const suffix = Number(right)
    if (!Number.isInteger(suffix) || suffix <= 0) return { invalid: true }
    start = Math.max(0, totalSize - suffix)
    end = totalSize - 1
  } else {
    start = Number(left)
    end = right === '' ? totalSize - 1 : Number(right)
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || start >= totalSize) {
      return { invalid: true }
    }
    end = Math.min(end, totalSize - 1)
  }
  return { invalid: false, start, end }
}

export async function startLocalAssetServer({ roots = {}, host = '127.0.0.1', port = 0, requireToken = true, ttlMs = 0 } = {}) {
  const sessionToken = randomBytes(24).toString('hex')
  const expiresAt = ttlMs > 0 ? Date.now() + Number(ttlMs) : null
  let revoked = false
  const resolvedRoots = {}
  for (const [prefix, dirPath] of Object.entries(roots)) {
    if (typeof dirPath === 'string' && dirPath.trim()) {
      try {
        resolvedRoots[prefix.replace(/^\/+|\/+$/g, '')] = await realpath(resolve(dirPath))
      } catch {
        // Skip non-existent optional root
      }
    }
  }

  let listeningPort = 0
  const server = http.createServer(async (req, res) => {
    try {
      if (revoked || (expiresAt !== null && Date.now() > expiresAt)) {
        res.writeHead(401, { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' })
        res.end('Session expired or revoked')
        return
      }

      const method = String(req.method || 'GET').toUpperCase()
      if (method !== 'GET' && method !== 'HEAD') {
        res.writeHead(405, { Allow: 'GET, HEAD' })
        res.end('Method Not Allowed')
        return
      }

      const url = new URL(req.url || '/', `http://${host}`)
      let cleanPath = decodeURIComponent(url.pathname).replace(/^\/+/, '')
      let pathToken = null
      if (cleanPath.startsWith('t/')) {
        const parts = cleanPath.slice(2)
        const nextSlash = parts.indexOf('/')
        if (nextSlash >= 0) {
          pathToken = parts.slice(0, nextSlash)
          cleanPath = parts.slice(nextSlash + 1)
        } else {
          pathToken = parts
          cleanPath = ''
        }
      }

      if (requireToken) {
        const authHeader = String(req.headers.authorization || '')
        const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
        const headerToken = typeof req.headers['x-dsh-token'] === 'string' ? req.headers['x-dsh-token'].trim() : null
        const queryToken = url.searchParams.get('token')
        const supplied = pathToken || bearerToken || headerToken || queryToken
        if (!safeTokenMatch(sessionToken, supplied)) {
          res.writeHead(401, { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' })
          res.end('Unauthorized')
          return
        }
      }

      const slash = cleanPath.indexOf('/')
      const prefix = slash >= 0 ? cleanPath.slice(0, slash) : cleanPath
      const subPath = slash >= 0 ? cleanPath.slice(slash + 1) : ''
      const rootDir = resolvedRoots[prefix]
      if (!rootDir || !subPath) {
        res.writeHead(404)
        res.end('Not found')
        return
      }
      const candidate = resolve(join(rootDir, subPath))
      if (!inside(rootDir, candidate)) {
        res.writeHead(403)
        res.end('Forbidden')
        return
      }
      const lst = await lstat(candidate)
      if (lst.isSymbolicLink() || !lst.isFile()) {
        res.writeHead(403)
        res.end('Forbidden')
        return
      }
      const canonical = await realpath(candidate)
      if (!inside(rootDir, canonical)) {
        res.writeHead(403)
        res.end('Forbidden')
        return
      }

      const totalSize = lst.size
      const ext = extname(canonical).toLowerCase()
      const mime = MIME_TYPES[ext] || 'application/octet-stream'
      const headers = {
        'Content-Type': mime,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
      }
      if (ext === '.html' || ext === '.js' || ext === '.mjs' || ext === '.svg') {
        headers['Content-Security-Policy'] = "default-src 'self'; script-src 'self' 'unsafe-inline' blob: data:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; object-src 'none'"
      }
      const origin = req.headers.origin
      if (origin && (origin === `http://${host}:${listeningPort}` || origin === `http://localhost:${listeningPort}`)) {
        headers['Access-Control-Allow-Origin'] = origin
        headers['Vary'] = 'Origin'
      }

      const range = req.headers.range ? parseByteRange(req.headers.range, totalSize) : null
      if (range?.invalid) {
        res.writeHead(416, { ...headers, 'Content-Range': `bytes */${totalSize}` })
        res.end()
        return
      }

      if (range && totalSize > 0) {
        const chunkLen = range.end - range.start + 1
        res.writeHead(206, {
          ...headers,
          'Content-Range': `bytes ${range.start}-${range.end}/${totalSize}`,
          'Content-Length': String(chunkLen),
        })
        if (method === 'HEAD') { res.end(); return }
        createReadStream(canonical, { start: range.start, end: range.end }).pipe(res)
        return
      }

      res.writeHead(200, { ...headers, 'Content-Length': String(totalSize) })
      if (method === 'HEAD') { res.end(); return }
      createReadStream(canonical).pipe(res)
    } catch {
      res.writeHead(404)
      res.end('Not found')
    }
  })

  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen)
    server.listen(port, host, () => resolveListen())
  })

  const addr = server.address()
  listeningPort = addr.port
  const rawBaseUrl = `http://${host}:${addr.port}`
  return {
    ok: true,
    token: sessionToken,
    rawBaseUrl,
    baseUrl: requireToken ? `${rawBaseUrl}/t/${sessionToken}` : rawBaseUrl,
    roots: resolvedRoots,
    revoke: () => { revoked = true },
    close: () => new Promise(res => {
      revoked = true
      try { server.closeAllConnections?.() } catch {}
      server.close(() => res())
    }),
  }
}
