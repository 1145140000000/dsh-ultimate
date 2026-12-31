/**
 * IM / Webhook Render Completion Notifier.
 *
 * Formats and optionally dispatches render completion payloads to Feishu,
 * Discord, Telegram, QQ/OneBot, or generic HTTP webhooks.
 */

import { lookup } from 'node:dns/promises'
import { assertEgress } from './side-effect-boundary.js'
import { guardedEgress } from './egress-guard.js'

// Default transport (Round 12): egress permit + DNS pinning + fresh
// no-pool Agent via guardedEgress. Webhooks never follow redirects
// (maxRedirects: 0); a redirect response is refused, not chased.

export function buildWebhookPayload({
  provider = 'generic',
  title = 'DSH Ultimate 3.0 渲染完成',
  status = 'completed',
  outputPath = '',
  durationSec = null,
  details = '',
} = {}) {
  const summary = `[${title}] 状态=${status}${durationSec ? ` | 时长=${durationSec}s` : ''}${outputPath ? ` | 产物=${outputPath}` : ''}${details ? ` | ${details}` : ''}`
  if (provider === 'feishu') {
    return { msg_type: 'text', content: { text: summary } }
  }
  if (provider === 'discord') {
    return { content: summary }
  }
  if (provider === 'telegram') {
    return { text: summary }
  }
  return { event: 'dsh.render.completed', title, status, outputPath, durationSec, details, text: summary }
}


export async function sendRenderWebhook({
  webhookUrl,
  provider = 'generic',
  title = 'DSH Ultimate 3.0 渲染完成',
  status = 'completed',
  outputPath = '',
  durationSec = null,
  details = '',
  fetchFn = null,
  lookupFn = lookup,
  allowPrivateNetwork = false,
  authorizationId = 'webhook',
  audit = null,
} = {}) {
  const urlStr = String(webhookUrl || '').trim()
  const egress = assertEgress({ url: urlStr, purpose: 'webhook', allowPrivateNetwork, allowHttp: true })
  if (!egress.ok) {
    const code = egress.code === 'egress-ssrf-blocked' ? 'ssrf-blocked' : 'invalid-webhook-url'
    return { ok: false, code, error: `webhook egress refused: ${egress.code}` }
  }
  const parsedUrl = egress.url
  const payload = buildWebhookPayload({ provider, title, status, outputPath, durationSec, details })
  try {
    let resp
    if (typeof fetchFn === 'function') {
      // Injected transport (tests / explicit caller choice): egress policy
      // above still applies; DNS pinning is the default transport's job.
      resp = await fetchFn(urlStr, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        ...(allowPrivateNetwork ? {} : { redirect: 'manual' }),
      })
    } else {
      const body = JSON.stringify(payload)
      const guarded = await guardedEgress({
        url: urlStr, purpose: 'webhook', authorizationId, method: 'POST',
        headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) },
        body, maxRedirects: 0, timeoutMs: 15000, lookupFn,
        allowPrivateNetwork, allowHttp: true, audit,
      })
      if (!guarded.ok && guarded.status === undefined) {
        const code = guarded.code === 'egress-redirect-limit' ? 'ssrf-redirect-blocked'
          : guarded.code === 'AUDIT_UNAVAILABLE' ? 'AUDIT_UNAVAILABLE' : 'ssrf-blocked'
        return { ok: false, code, provider, error: `webhook egress refused: ${guarded.code}` }
      }
      resp = guarded
    }
    if (!allowPrivateNetwork && resp.status >= 300 && resp.status < 400) {
      return { ok: false, code: 'ssrf-redirect-blocked', status: resp.status, provider, error: `Refusing redirect from webhook target (HTTP ${resp.status})` }
    }
    return { ok: resp.ok, status: resp.status, provider, payload }
  } catch (err) {
    const rawMsg = String(err.message || err)
    const redacted = rawMsg.split(urlStr).join(`${parsedUrl.origin}/[redacted]`).replace(/https?:\/\/[^\s"'<>]+/gi, m => {
      try { return `${new URL(m).origin}/[redacted]` } catch { return '[redacted-url]' }
    })
    return { ok: false, code: 'webhook-failed', error: redacted, provider }
  }
}
