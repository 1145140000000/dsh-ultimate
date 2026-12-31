// R14-01 host proxy upstream: guarded loopback transport only.
// Permit + durable audit + body cap + redirect refusal via
// guardedFetchAdapter; upstream origin must be loopback, poisoned
// state yields zero connections.
import { guardedFetchAdapter } from './egress-guard.js'

export async function hostProxyFetch(st, pathAndQuery, opts = {}) {
  let base
  try { base = new URL(st.url) } catch { throw Object.assign(new Error('webui upstream invalid'), { code: 'host-proxy-upstream-invalid' }) }
  const host = base.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  const loopback = host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host)
  if (!loopback || !['http:', 'https:'].includes(base.protocol)) {
    throw Object.assign(new Error('webui upstream not loopback'), { code: 'host-proxy-upstream-not-loopback' })
  }
  const target = new URL(pathAndQuery, base)
  if (target.origin !== base.origin) throw Object.assign(new Error('host proxy origin escape'), { code: 'host-proxy-origin-escape' })
  const fetchGuarded = guardedFetchAdapter({
    purpose: 'host-proxy:webui', allowPrivateNetwork: true, privateOnlyLoopback: true,
    allowHttp: true, timeoutMs: 15000, maxBodyBytes: 16 * 1024 * 1024, maxRedirects: 0,
  })
  return fetchGuarded(target.toString(), { ...opts, redirect: 'error' })
}
