import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBlenderPythonScript } from '../lib/blender-renderer.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

test('phase18 Cycles tiers enable denoising data passes, 16-bit Half EXR, fixed seed, and optional pack_all', () => {
  const res = buildBlenderPythonScript({
    preset: 'chrome-orb-studio',
    renderTier: 'cycles-4k-final',
    packAssets: true,
  })
  assert.equal(res.ok, true)
  assert.equal(res.engine, 'CYCLES')
  assert.equal(res.samples, 128)
  assert.ok(res.code.includes('image_settings.file_format = "OPEN_EXR"'))
  assert.ok(res.code.includes('image_settings.color_depth = "16"'))
  assert.ok(res.code.includes('scene.cycles.seed = 0'))
  assert.ok(res.code.includes('scene.cycles.use_animated_seed = False'))
  assert.ok(res.code.includes('_vl.use_pass_normal = True'))
  assert.ok(res.code.includes('_vl.use_pass_diffuse_color = True'))
  assert.ok(res.code.includes('_vl.cycles.denoising_store_passes = True'))
  assert.ok(res.code.includes('bpy.ops.file.pack_all()'))
})

test('phase18 explicit overrides disable denoising passes and allow 32-bit EXR + custom seed', () => {
  const res = buildBlenderPythonScript({
    preset: 'chrome-orb-studio',
    renderTier: 'cycles-1080p-draft',
    exrColorDepth: '32',
    denoisingDataPasses: false,
    cyclesSeed: 42,
    packAssets: false,
  })
  assert.ok(res.code.includes('image_settings.color_depth = "32"'))
  assert.ok(res.code.includes('scene.cycles.seed = 42'))
  assert.ok(!res.code.includes('denoising_store_passes = True'))
  assert.ok(!res.code.includes('bpy.ops.file.pack_all()'))
})

test('phase18 AGENT-REVIEW-PROTOCOL.md exists in docs', () => {
  const docPath = join(__dirname, '..', '..', 'docs', 'AGENT-REVIEW-PROTOCOL.md')
  assert.equal(existsSync(docPath), true)
})
