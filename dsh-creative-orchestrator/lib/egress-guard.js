/**
 * Egress permit + constrained transport (Round 12, GPT 11.5).
 *
 * Every production external connection goes: authorization-bound
 * single-use permit -> DNS resolve+validate+pin -> durable audit intent
 * -> synchronous permit commit -> http/https request on a fresh
 * keepAlive:false Agent to the pinned address (hostname preserved for
 * Host/SNI/cert). Redirects are manual: each hop is a full new cycle
 * (same purpose, new permit, new origin authorization), https->http
 * downgrade refused, sensitive headers stripped cross-origin,
 * non-idempotent bodies never replayed across redirects.
 *
 * Built-in fetch() is Undici: agent:false does NOT disable its pooling,
 * so guarded production egress never uses global fetch. Injected
 * transports are test-only adapters that receive the already-committed
 * destination; they cannot decide authorization.
 */
import { createHash, randomBytes } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import { assertEgress, resolvePinnedEgress, appendAuditDurable } from './side-effect-boundary.js'
import { sanitizeNumber, sanitizeObject } from './core/spec-engine.js'

const permits = new Map()
const revoked = new Set()
const destinationDigest = url => createHash('sha256').update(`${url.origin}${url.pathname}`).digest('hex')

export function createEgressPermit({ authorizationId, purpose, url, method = 'GET', redirectHop = 0, ttlMs = 60000, now = Date.now, audit = null, allowPrivateNetwork = false, allowHttp = true } = {}) {
  const deny = code => {
    appendAuditDurable(audit, { event: 'execution.permit_denied', kind: 'egress', purpose: purpose || null, code })
    return { ok: false, code }
  }
  if (!authorizationId || !purpose) return deny('egress-permit-input-invalid')
  const egress = assertEgress({ url, purpose, allowHttp, allowPrivateNetwork })
  if (!egress.ok) return deny(egress.code)
  const permit = {
    permitId: `egress-${randomBytes(16).toString('hex')}`,
    authorizationId, purpose, method: String(method).toUpperCase(),
    origin: egress.origin, destinationDigest: destinationDigest(egress.url),
    redirectHop, issuedAt: now(), expiresAt: now() + ttlMs, consumed: false,
    pinnedAddress: null,
  }
  const issued = appendAuditDurable(audit, {
    event: 'execution.permit_issued', kind: 'egress', permitId: permit.permitId,
    authorizationId, purpose, method: permit.method, redirectHop,
    destinationDigest: permit.destinationDigest,
  })
  if (!issued.ok) return { ok: false, code: 'AUDIT_UNAVAILABLE', retryable: true }
  permits.set(permit.permitId, permit)
  return { ok: true, permit }
}
export function revokeEgressPermit(permitId) { revoked.add(permitId); return { ok: true } }

/** Synchronous commit: revalidate + consume + audit intent, no await
 *  between validation and the caller's connect. Audit intent failure
 *  refuses (AUDIT_UNAVAILABLE) and the permit is NOT consumed. */
export function commitEgressPermit(permitId, { url, method = null, pinnedAddress = null, audit = null, now = Date.now } = {}) {
  const deny = code => {
    appendAuditDurable(audit, { event: 'execution.permit_denied', kind: 'egress', permitId, code })
    return { ok: false, code }
  }
  const permit = permits.get(permitId)
  if (!permit) return deny('egress-permit-unknown')
  if (permit.consumed) return deny('egress-permit-replay')
  if (revoked.has(permitId)) return deny('egress-permit-revoked')
  if (now() > permit.expiresAt) return deny('egress-permit-expired')
  let parsed
  try { parsed = new URL(String(url)) } catch { return deny('egress-invalid-url') }
  if (parsed.origin !== permit.origin) return deny('egress-permit-origin-mismatch')
  if (destinationDigest(parsed) !== permit.destinationDigest) return deny('egress-permit-destination-mismatch')
  if (method && String(method).toUpperCase() !== permit.method) return deny('egress-permit-method-mismatch')
  const intent = appendAuditDurable(audit, {
    event: 'execution.permit_commit_intent', kind: 'egress', permitId,
    authorizationId: permit.authorizationId, purpose: permit.purpose,
    method: permit.method, redirectHop: permit.redirectHop,
    destinationDigest: permit.destinationDigest, pinnedAddress: pinnedAddress || null,
  })
  if (!intent.ok) return { ok: false, code: 'AUDIT_UNAVAILABLE', retryable: true }
  permit.consumed = true
  permit.pinnedAddress = pinnedAddress || null
  appendAuditDurable(audit, {
    event: 'execution.permit_committed', kind: 'egress', permitId,
    authorizationId: permit.authorizationId, purpose: permit.purpose, redirectHop: permit.redirectHop,
  })
  return { ok: true, code: 'committed', permit }
}

const SENSITIVE_HEADERS = new Set(['authorization', 'cookie', 'proxy-authorization', 'x-api-key'])
function stripSensitive(headers) {
  const out = sanitizeObject(headers)
  for (const k of Object.keys(out)) if (SENSITIVE_HEADERS.has(k.toLowerCase())) delete out[k]
  return out
}

/** One constrained request: fresh Agent (keepAlive:false => no pooled
 *  reuse across permits), pinned lookup, manual redirect surface. */
function constrainedRequest(url, { method, headers, body, pinnedLookup, timeoutMs, maxBodyBytes = 0 }) {
  return new Promise((resolveReq, rejectReq) => {
    const mod = url.protocol === 'https:' ? https : http
    const Agent = url.protocol === 'https:' ? https.Agent : http.Agent
    const safeTimeout = sanitizeNumber(timeoutMs, { fallback: 20000, min: 1, max: 300000, integer: true })
    const req = mod.request(url, {
      method, headers, timeout: safeTimeout,
      agent: new Agent({ keepAlive: false, maxSockets: 1 }),
      ...(pinnedLookup ? { lookup: pinnedLookup } : {}),
    }, res => {
      const chunks = []
      let received = 0
      res.on('data', c => {
        received += c.length
        if (maxBodyBytes > 0 && received > maxBodyBytes) {
          req.destroy(Object.assign(new Error('egress body exceeds limit'), { code: 'egress-body-too-large' }))
          return
        }
        chunks.push(c)
      })
      res.on('end', () => {
        const buf = Buffer.concat(chunks)
        resolveReq({
          status: res.statusCode, ok: res.statusCode >= 200 && res.statusCode < 300,
          headers: { get: k => res.headers[String(k).toLowerCase()] ?? null, raw: res.headers },
          body: buf, text: async () => buf.toString('utf8'),
          json: async () => JSON.parse(buf.toString('utf8')),
        })
      })
    })
    req.on('timeout', () => req.destroy(Object.assign(new Error('egress timed out'), { code: 'egress-timeout' })))
    req.on('error', rejectReq)
    if (body !== undefined && body !== null) req.write(body)
    req.end()
  })
}

/**
 * Guarded egress with per-hop re-authorization. Returns
 * { ok, status, headers, body, text, json, hops } or { ok:false, code }.
 * testTransport (tests only) receives { url, method, headers, body,
 * permit } AFTER commit and must return { status, headers:{get}, body }.
 */
export async function guardedEgress({
  url, purpose, authorizationId, method = 'GET', headers = {}, body = null,
  maxRedirects = 5, timeoutMs = 20000, lookupFn = lookup,
  allowPrivateNetwork = false, allowHttp = false, audit = null, testTransport = null,
  redirectMode = 'follow', maxBodyBytes = 0, privateOnlyLoopback = false,
} = {}) {
  if (!authorizationId || !purpose) return { ok: false, code: 'egress-authorization-required' }
  let currentUrl = String(url || '')
  let currentMethod = String(method).toUpperCase()
  let currentHeaders = sanitizeObject(headers)
  const safeTimeoutMs = sanitizeNumber(timeoutMs, { fallback: 20000, min: 1, max: 300000, integer: true })
  let currentBody = body
  const initialOrigin = (() => { try { return new URL(currentUrl).origin } catch { return null } })()
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const egress = assertEgress({ url: currentUrl, purpose, allowPrivateNetwork, allowHttp })
    if (!egress.ok) return { ok: false, code: egress.code, hops: hop }
    if (privateOnlyLoopback && allowPrivateNetwork) {
      // Narrow private allowance to loopback only (Round 13 finding 3.5):
      // LAN/metadata destinations stay refused even for local modules.
      const host = egress.url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
      const loopback = host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host)
      const publicCheck = assertEgress({ url: currentUrl, purpose, allowPrivateNetwork: false, allowHttp })
      if (!loopback && !publicCheck.ok) return { ok: false, code: 'egress-private-nonloopback-refused', hops: hop }
    }
    // DNS resolution is itself egress: audit intent before resolving.
    const resolveIntent = appendAuditDurable(audit, {
      event: 'egress.resolve_intent', purpose, redirectHop: hop,
      destinationDigest: destinationDigest(egress.url),
    })
    if (!resolveIntent.ok) return { ok: false, code: 'AUDIT_UNAVAILABLE', retryable: true, hops: hop }
    const pinned = await resolvePinnedEgress({ url: currentUrl, lookupFn, allowPrivateNetwork, allowHttp, purpose, audit })
    if (!pinned.ok) return { ok: false, code: pinned.code, hops: hop }
    const created = createEgressPermit({ authorizationId, purpose, url: currentUrl, method: currentMethod, redirectHop: hop, audit, allowPrivateNetwork, allowHttp })
    if (!created.ok) return { ok: false, code: created.code, hops: hop }
    const committed = commitEgressPermit(created.permit.permitId, {
      url: currentUrl, method: currentMethod, pinnedAddress: pinned.pinned?.address || null, audit,
    })
    if (!committed.ok) return { ok: false, code: committed.code, hops: hop }
    let resp
    try {
      resp = typeof testTransport === 'function'
        ? await testTransport({ url: pinned.url, method: currentMethod, headers: currentHeaders, body: currentBody, permit: committed.permit })
        : await constrainedRequest(pinned.url, { method: currentMethod, headers: currentHeaders, body: currentBody, pinnedLookup: pinned.lookup, timeoutMs: safeTimeoutMs, maxBodyBytes })
    } catch (e) {
      appendAuditDurable(audit, { event: 'execution.operation_failed', kind: 'egress', permitId: created.permit.permitId, code: String(e?.code || 'egress-failed') })
      return { ok: false, code: String(e?.code || 'egress-failed'), hops: hop }
    }
    const status = resp.status
    if (status >= 300 && status < 400 && redirectMode !== 'follow') {
      // manual/error: caller owns redirect semantics; permit for this
      // hop is already consumed and audited, no further hop is taken.
      appendAuditDurable(audit, { event: 'execution.operation_completed', kind: 'egress', permitId: created.permit.permitId, status })
      return { ok: false, status, headers: resp.headers, body: resp.body, text: resp.text, json: resp.json, hops: hop, finalOrigin: pinned.url.origin, redirect: true }
    }
    if (status >= 300 && status < 400) {
      const location = resp.headers?.get?.('location')
      if (!location) return { ok: false, code: 'egress-redirect-no-location', status, hops: hop }
      if (hop === maxRedirects) return { ok: false, code: 'egress-redirect-limit', status, hops: hop }
      let next
      try { next = new URL(location, pinned.url) } catch { return { ok: false, code: 'egress-redirect-invalid', status, hops: hop } }
      // R15-08: loopback-only allowance is origin-pinned; a redirect to
      // another loopback port is a destination escape, not a follow.
      if (privateOnlyLoopback && initialOrigin && next.origin !== initialOrigin) {
        return { ok: false, code: 'egress-redirect-origin-escape', status, hops: hop }
      }
      if (pinned.url.protocol === 'https:' && next.protocol === 'http:') {
        return { ok: false, code: 'egress-redirect-downgrade-refused', status, hops: hop }
      }
      if (next.origin !== pinned.url.origin) currentHeaders = stripSensitive(currentHeaders)
      if (status === 303 || ((status === 301 || status === 302) && currentMethod === 'POST')) {
        currentMethod = 'GET'; currentBody = null
        currentHeaders = stripSensitive({ ...currentHeaders })
        delete currentHeaders['content-type']; delete currentHeaders['Content-Type']
        delete currentHeaders['content-length']; delete currentHeaders['Content-Length']
      } else if (!['GET', 'HEAD'].includes(currentMethod)) {
        return { ok: false, code: 'egress-redirect-body-replay-refused', status, hops: hop }
      }
      currentUrl = next.toString()
      continue
    }
    appendAuditDurable(audit, { event: 'execution.operation_completed', kind: 'egress', permitId: created.permit.permitId, status })
    return { ok: resp.ok ?? (status >= 200 && status < 300), status, headers: resp.headers, body: resp.body, text: resp.text, json: resp.json, hops: hop, finalOrigin: pinned.url.origin }
  }
  return { ok: false, code: 'egress-redirect-limit' }
}

/**
 * Fetch-shaped adapter over guardedEgress (Round 13): lets legacy
 * fetchImpl seams default to the guarded transport without rewriting
 * callers. authorizationId must be purpose-bound (equal to purpose or
 * `purpose:...`) so a literal id minted for one module cannot be spent
 * as another module's authority. Redirect modes map to guard
 * semantics: follow = per-hop re-authorization, manual = return the
 * 3xx (caller must re-enter through a guarded path to follow),
 * error = throw on any 3xx. Guard refusals throw with .code; HTTP
 * error statuses resolve like fetch. Body is fully buffered with an
 * optional hard cap (maxBodyBytes) enforced during receive.
 */
export function guardedFetchAdapter({
  purpose, authorizationId = purpose, allowPrivateNetwork = false, allowHttp = false,
  maxRedirects = 5, timeoutMs = 30000, audit = null, lookupFn = lookup, maxBodyBytes = 0, privateOnlyLoopback = false,
} = {}) {
  if (!purpose || typeof purpose !== 'string') throw new TypeError('guardedFetchAdapter: purpose is required')
  if (authorizationId !== purpose && !String(authorizationId).startsWith(`${purpose}:`)) {
    throw new TypeError('guardedFetchAdapter: authorizationId must be purpose-bound')
  }
  return async function guardedFetch(url, opts = {}) {
    if (opts.signal?.aborted) throw Object.assign(new Error('egress aborted'), { code: 'egress-aborted' })
    const redirectMode = opts.redirect === 'manual' ? 'manual' : opts.redirect === 'error' ? 'error' : 'follow'
    const headers = sanitizeObject(opts.headers)
    let body = opts.body ?? null
    if (body !== null && typeof body !== 'string' && !Buffer.isBuffer(body)) body = String(body)
    if (body !== null && headers['content-length'] === undefined && headers['Content-Length'] === undefined) {
      headers['content-length'] = Buffer.byteLength(body)
    }
    const r = await guardedEgress({
      url: String(url), purpose, authorizationId,
      method: opts.method || 'GET', headers, body,
      maxRedirects, timeoutMs, lookupFn, allowPrivateNetwork, allowHttp, audit,
      redirectMode, maxBodyBytes, privateOnlyLoopback,
    })
    if (r.status === undefined) throw Object.assign(new Error(`egress refused: ${r.code}`), { code: r.code })
    if (redirectMode === 'error' && r.status >= 300 && r.status < 400) {
      throw Object.assign(new Error(`egress redirect refused (HTTP ${r.status})`), { code: 'egress-redirect-refused', status: r.status })
    }
    const buf = Buffer.isBuffer(r.body) ? r.body : Buffer.from(r.body || '')
    return {
      ok: r.status >= 200 && r.status < 300, status: r.status,
      headers: r.headers, body: buf,
      text: async () => buf.toString('utf8'),
      json: async () => JSON.parse(buf.toString('utf8')),
      arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    }
  }
}
