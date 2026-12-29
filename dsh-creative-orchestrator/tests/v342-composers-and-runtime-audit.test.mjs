import test from 'node:test'
import assert from 'node:assert/strict'
import { validateExternalServiceEndpoint, buildGeminiCliArgs } from '../lib/external-runtime.js'
import { buildShowcaseAudioCues, composeStyleShowcaseHtml, buildGridShowcaseLayout } from '../lib/style-showcase-composer.js'
import { buildGlslShaderHtml, buildOsWindowTunnelHtml } from '../lib/kinetic-primitives.js'
import { buildCodeReconstructedSceneHtml } from '../lib/image-code-reconstructor.js'
import { composeHybrid3dPopoutHtml } from '../lib/hybrid-3d-compositor.js'
import { composeAppleMotionHtml } from '../lib/design-engineer.js'

test('v342 external-runtime blocks multi-trailing-dot, expanded IPv6, hex IPv4-mapped IPv6, and null bytes', () => {
  const blocked = [
    'https://metadata.google.internal../v1',
    'https://[0:0:0:0:0:0:0:1]/',
    'https://[0:0:0:0:0:0:0:0]/',
    'https://[::ffff:7f00:1]/',
    'https://[::ffff:a9fe:a9fe]/',
  ]
  for (const endpoint of blocked) {
    const res = validateExternalServiceEndpoint('openai-compatible', endpoint)
    assert.equal(res.ok, false, endpoint)
  }

  const nullDir = buildGeminiCliArgs({ prompt: 'hi', includeDirs: ['/tmp/a\0b'] })
  assert.equal(nullDir.ok, false)
})

test('v342 style-showcase-composer guards Infinity duration loop, script JSON escapes, and prototype keys', () => {
  const cues = buildShowcaseAudioCues([{ type: 'opening-code-burst', durationSec: Infinity }], 120)
  assert.equal(Number.isFinite(cues.totalDurationSec), true)
  assert.ok(cues.cues.length < 100)

  const html = composeStyleShowcaseHtml({
    segments: [{ type: 'title-card-slam', durationSec: Infinity, title: '</script>\u2028\u2029' }],
  })
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1]
  assert.equal(script.includes('</script>'), false)
  assert.equal(script.includes('\u2028'), false)
  assert.equal(script.includes('\u2029'), false)
  assert.equal(script.includes('\\u003c/script\\u003e'), true)

  const grid = buildGridShowcaseLayout({ layout: 'toString' })
  assert.equal(grid.layout, '4x3')
})

test('v342 kinetic-primitives blocks Object.prototype shader preset and escapes script JSON', () => {
  const glslHtml = buildGlslShaderHtml({ preset: 'toString' })
  assert.equal(glslHtml.includes('function toString()'), false)
  assert.equal(glslHtml.includes('BLACK-HOLE-ACCRETION'), true)

  const winHtml = buildOsWindowTunnelHtml({ title: '</script>\u2028\u2029', statusText: 'ok&\u2028' })
  const script = winHtml.match(/<script>([\s\S]*?)<\/script>/)[1]
  assert.equal(script.includes('\u2028'), false)
  assert.equal(script.includes('\u2029'), false)
  assert.equal(script.includes('\\u2028'), true)
})

test('v342 image-code-reconstructor escapes script JSON and clamps Infinity tilt/opacity', () => {
  const res = buildCodeReconstructedSceneHtml({
    mode: 'blueprint',
    underlayOpacity: Infinity,
    perspectiveTiltDeg: Infinity,
    elements: [{ id: 'e1', label: '</script>\u2028\u2029', xPct: 50, yPct: 50 }],
  })
  const html = typeof res === 'string' ? res : res.html
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1]
  assert.equal(script.includes('</script>'), false)
  assert.equal(script.includes('\u2028'), false)
  assert.equal(script.includes('\u2029'), false)
  assert.equal(script.includes('const TILT = 0;'), true)
})

test('v342 hybrid-3d-compositor and design-engineer handle Infinity duration and escape script JSON', () => {
  const hybridHtml = composeHybrid3dPopoutHtml({ title: 'Test', subtitle: 'Sub' })
  assert.ok(hybridHtml.includes('const FRAMES = '))

  const deHtml = composeAppleMotionHtml({
    durationSec: Infinity,
    fps: 30,
    title: 'Finite Check',
  })
  const script = deHtml.match(/<script>([\s\S]*?)<\/script>/)[1]
  assert.equal(script.includes('Infinity'), false)
  assert.ok(script.includes('const FRAMES = '))
})
