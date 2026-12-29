import test from 'node:test'
import assert from 'node:assert/strict'
import { buildThreeBandMotionCurves } from '../lib/audio-analysis.js'
import { buildMatterDropHtml, buildRoughSketchHtml } from '../lib/library-templates.js'
import { resolveTemplateAndVariant, buildComponentSceneHtml } from '../lib/remotion-style-components.js'
import { buildWebglPostOverlayScript } from '../lib/webgl-post-shader.js'
import { buildSequentialPhysicsTrailsHtml } from '../lib/sequential-renderer.js'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

test('v343 audio-analysis clamps Infinity durationSec/fps/bpm without RangeError or OOM', () => {
  const res = buildThreeBandMotionCurves({ durationSec: Infinity, fps: Infinity, bpm: Infinity })
  assert.ok(Array.isArray(res.frames))
  assert.ok(res.frames.length >= 1 && res.frames.length <= 432000)
})

test('v343 library-templates blocks prototype palette keys and escapes script JSON', () => {
  const html = buildMatterDropHtml({
    words: ['</script>\u2028\u2029'],
    palette: 'toString',
  })
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])
  const appScript = scripts[scripts.length - 1]
  assert.equal(appScript.includes('</script>'), false)
  assert.equal(appScript.includes('\u2028'), false)
  assert.equal(appScript.includes('\u2029'), false)
  assert.equal(appScript.includes('\\u003c/script\\u003e'), true)

  const rough = buildRoughSketchHtml({ palette: 'constructor' })
  assert.ok(rough.includes('HELIO-CENTRIC MODEL'))
})

test('v343 remotion-style-components blocks Object.prototype template IDs and escapes script JSON', () => {
  const resolved = resolveTemplateAndVariant('toString', 'constructor')
  assert.equal(resolved.masterId, 'Hypercut2DStage')

  const html = buildComponentSceneHtml({
    templateId: 'toString',
    props: { title: '</script>\u2028\u2029&<>' },
  })
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1]
  assert.equal(script.includes('</script>'), false)
  assert.equal(script.includes('\u2028'), false)
  assert.equal(script.includes('\u2029'), false)
  assert.equal(script.includes('\\u003c/script\\u003e'), true)
})

test('v343 webgl-post-shader escapes >, &, U+2028, and U+2029 inside inline script', () => {
  const snippet = buildWebglPostOverlayScript({})
  assert.equal(snippet.includes('\u2028'), false)
  assert.equal(snippet.includes('\u2029'), false)
  assert.ok(snippet.includes('window.__DSH_webglPostFx='))
})

test('v343 sequential-renderer guards prototype palette and Infinity renderFrame while loop', () => {
  const html = buildSequentialPhysicsTrailsHtml({ palette: 'toString', fps: 30 })
  assert.ok(html.includes('Number.isFinite(numT)'))
  assert.ok(html.includes('Math.min(72000'))
})

test('v343 threejs-renderer uses safeJsonForScript for revisionCheck and projectConfig', () => {
  const src = readFileSync(resolve(__dirname, '../lib/threejs-renderer.js'), 'utf8')
  assert.ok(src.includes('function safeJsonForScript('))
  assert.ok(src.includes('const project=${safeJsonForScript(projectConfig)};'))
  assert.ok(src.includes('const revisionJson = project.threeRevision ? safeJsonForScript'))
})
