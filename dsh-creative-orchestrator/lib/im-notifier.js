/**
 * IM / Webhook Render Completion Notifier.
 *
 * Formats and optionally dispatches render completion payloads to Feishu,
 * Discord, Telegram, QQ/OneBot, or generic HTTP webhooks.
 */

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


function isBlockedSsrfHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '')
  if (!h) return true
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h === 'metadata.google.internal') return true
  if (h === '::' || h === '::1' || h === '0:0:0:0:0:0:0:0' || h === '0:0:0:0:0:0:0:1' || h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true
  const v4Mapped = /^(?:0{1,4}:){0,5}ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(h) || /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(h)
  if (v4Mapped) return isBlockedSsrfHost(v4Mapped[1])
  const v4MappedHex = /^(?:0{1,4}:){0,5}ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(h) || /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(h)
  if (v4MappedHex) {
    const hi = parseInt(v4MappedHex[1], 16)
    const lo = parseInt(v4MappedHex[2], 16)
    return isBlockedSsrfHost(`${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`)
  }
  if (h === '0.0.0.0' || h.startsWith('127.') || h.startsWith('169.254.') || h.startsWith('10.') || h.startsWith('192.168.')) return true
  const m100 = /^100\.(\d+)\./.exec(h)
  if (m100) {
    const second = Number(m100[1])
    if (second >= 64 && second <= 127) return true
  }
  const m172 = /^172\.(\d+)\./.exec(h)
  if (m172) {
    const second = Number(m172[1])
    if (second >= 16 && second <= 31) return true
  }
  return false
}

export async function sendRenderWebhook({
  webhookUrl,
  provider = 'generic',
  title = 'DSH Ultimate 3.0 渲染完成',
  status = 'completed',
  outputPath = '',
  durationSec = null,
  details = '',
  fetchFn = globalThis.fetch,
  allowPrivateNetwork = false,
} = {}) {
  const urlStr = String(webhookUrl || '').trim()
  if (/[\u0000-\u001f\u007f]/.test(urlStr)) {
    return { ok: false, code: 'invalid-webhook-url', error: 'webhookUrl must not contain control characters' }
  }
  if (!/^https?:\/\//i.test(urlStr)) {
    return { ok: false, code: 'invalid-webhook-url', error: 'webhookUrl must start with http:// or https://' }
  }
  let parsedUrl
  try {
    parsedUrl = new URL(urlStr)
  } catch {
    return { ok: false, code: 'invalid-webhook-url', error: 'webhookUrl is not a valid URL' }
  }
  if (!allowPrivateNetwork && isBlockedSsrfHost(parsedUrl.hostname)) {
    return { ok: false, code: 'ssrf-blocked', error: `Refusing webhook target host (${parsedUrl.hostname})` }
  }
  if (typeof fetchFn !== 'function') {
    return { ok: false, code: 'fetch-unavailable', error: 'global fetch is not available' }
  }
  const payload = buildWebhookPayload({ provider, title, status, outputPath, durationSec, details })
  try {
    const resp = await fetchFn(urlStr, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      ...(allowPrivateNetwork ? {} : { redirect: 'manual' }),
    })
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
