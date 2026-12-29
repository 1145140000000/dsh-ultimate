import test from 'node:test'
import assert from 'node:assert/strict'
import { sendRenderWebhook } from '../lib/im-notifier.js'
import { buildParallaxStageHtml } from '../lib/see-through-bridge.js'
import { setRuleToggle, applyRulePreset, buildDynamicDirectorPrompt } from '../lib/rules-and-prompts.js'
import {
  buildNatronPyScript,
  buildOtioTimelineJson,
  evaluateAeExpression,
  runRifeFrameInterpolation,
  runRealEsrganUpscale,
  runOtioConvert,
} from '../lib/linux-enhance-bridge.js'

test('v341 im-notifier blocks trailing-dot, IPv4-mapped IPv6, CGNAT, metadata, control chars, and 3xx redirects', async () => {
  const blockedUrls = [
    'http://localhost./hook',
    'http://sub.localhost./hook',
    'http://metadata.google.internal./computeMetadata/v1',
    'http://[::ffff:127.0.0.1]/hook',
    'http://[::ffff:7f00:1]/hook',
    'http://[::]/hook',
    'http://100.64.0.1/hook',
  ]
  for (const url of blockedUrls) {
    const res = await sendRenderWebhook({
      webhookUrl: url,
      fetchFn: async () => { throw new Error('must not be called') },
    })
    assert.equal(res.ok, false, url)
    assert.equal(res.code, 'ssrf-blocked', url)
  }

  const ctrlRes = await sendRenderWebhook({
    webhookUrl: 'https://example.com/hook\r\nX-Injected: 1',
    fetchFn: async () => { throw new Error('must not be called') },
  })
  assert.equal(ctrlRes.ok, false)
  assert.equal(ctrlRes.code, 'invalid-webhook-url')

  let seenRedirect = null
  const redirectRes = await sendRenderWebhook({
    webhookUrl: 'https://example.com/hook',
    fetchFn: async (_url, opts) => {
      seenRedirect = opts?.redirect
      return { ok: false, status: 302 }
    },
  })
  assert.equal(seenRedirect, 'manual')
  assert.equal(redirectRes.ok, false)
  assert.equal(redirectRes.code, 'ssrf-redirect-blocked')
})

test('v341 see-through-bridge escapes U+2028 and U+2029 inside embedded script JSON', () => {
  const html = buildParallaxStageHtml([
    { id: 'bg', name: 'line\u2028sep\u2029end', imageUrl: 'bg.png', depth: 0, order: 0 },
  ])
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(scriptMatch, 'expected inline <script> block')
  const script = scriptMatch[1]
  assert.equal(script.includes('\u2028'), false)
  assert.equal(script.includes('\u2029'), false)
  assert.equal(script.includes('\\u2028'), true)
  assert.equal(script.includes('\\u2029'), true)
})

test('v341 rules-and-prompts blocks inherited Object.prototype keys', () => {
  assert.equal(setRuleToggle('toString', true), null)
  assert.equal(setRuleToggle('constructor', true), null)
  assert.equal(setRuleToggle('__proto__', true), null)
  assert.equal(Object.prototype.toString.enabled, undefined)

  assert.equal(applyRulePreset('toString'), null)
  assert.equal(applyRulePreset('constructor'), null)

  const prompt = buildDynamicDirectorPrompt({
    toggles: Object.create({ hardRulesEnabled: { enabled: true } }),
  })
  assert.equal(prompt.includes('### 增强硬规则'), false)
})

test('v341 linux-enhance-bridge guards Python Infinity/NaN, null bytes, and OTIO/expression finiteness', async () => {
  const py = buildNatronPyScript({
    inputPath: 'in\0.mp4\u2028line',
    outputPath: 'out.png',
    gain: Infinity,
    saturation: -Infinity,
    glowRadius: Infinity,
    glowMix: Infinity,
    firstFrame: Infinity,
    lastFrame: NaN,
  })
  assert.equal(py.ok, true)
  assert.equal(py.script.includes('Infinity'), false)
  assert.equal(py.script.includes('NaN'), false)
  assert.equal(py.script.includes('\0'), false)
  assert.equal(py.script.includes('\\u2028'), true)

  const otio = buildOtioTimelineJson({
    fps: Infinity,
    clips: [{ path: 'a.mp4', inSec: Infinity, durationSec: Infinity }],
  })
  assert.equal(Number.isFinite(otio.fps), true)
  assert.equal(Number.isFinite(otio.totalDurationSec), true)
  assert.equal(JSON.stringify(otio).includes('null'), false)

  const expr = evaluateAeExpression('spring', {
    t: 0.5,
    duration: Infinity,
    freq: Infinity,
    decay: Infinity,
    baseValue: Infinity,
    targetValue: -Infinity,
  })
  assert.equal(expr.ok, true)
  assert.equal(Number.isFinite(expr.value), true)

  const rifeNull = await runRifeFrameInterpolation({ inputPath: 'a\0.mp4', outputPath: 'b.mp4' })
  assert.equal(rifeNull.ok, false)
  const esrganNull = await runRealEsrganUpscale({ inputPath: 'a.mp4', outputPath: 'b\0.mp4' })
  assert.equal(esrganNull.ok, false)
  const otioNull = await runOtioConvert({ otio: otio.otio, outputPath: 'out\0.fcpxml' })
  assert.equal(otioNull.ok, false)
})
