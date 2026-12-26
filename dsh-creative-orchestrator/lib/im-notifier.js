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
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '')
  if (!h) return true
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local')) return true
  if (h === '::1' || h === '0:0:0:0:0:0:0:1' || h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true
  if (h === '0.0.0.0' || h.startsWith('127.') || h.startsWith('169.254.') || h.startsWith('10.') || h.startsWith('192.168.')) return true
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
    })
    return { ok: resp.ok, status: resp.status, provider, payload }
  } catch (err) {
    return { ok: false, code: 'webhook-failed', error: String(err.message || err), provider }
  }
}
