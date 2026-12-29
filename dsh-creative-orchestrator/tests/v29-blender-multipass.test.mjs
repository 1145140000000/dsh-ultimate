import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFileSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildBlenderPythonScript } from '../lib/blender-renderer.js'

test('v29 blender multi-pass emits viewLook, OPEN_EXR_MULTILAYER, Light Groups, Cryptomatte, and Mist', () => {
  const res = buildBlenderPythonScript({
    engine: 'CYCLES',
    renderTier: 'final',
    viewTransform: 'AgX',
    viewLook: 'AgX - Medium High Contrast',
    outputFormat: 'OPEN_EXR_MULTILAYER',
    exrColorDepth: '16',
    lightGroups: true,
    lightGroupGains: { Key: 1.32, Rim: 1.2, World: 0.64 },
    cryptomatte: true,
    mistPass: true,
    enableCompositor: true,
  })
  const script = res.code
  assert.match(script, /scene\.render\.image_settings\.file_format = "OPEN_EXR_MULTILAYER"/)
  assert.match(script, /scene\.render\.image_settings\.color_depth = "16"/)
  assert.match(script, /scene\.view_settings\.look = "AgX - Medium High Contrast"/)
  assert.match(script, /use_pass_cryptomatte_object = True/)
  assert.match(script, /use_pass_cryptomatte_material = True/)
  assert.match(script, /use_pass_mist = True/)
  assert.match(script, /for _lg_name in \('Key', 'Rim', 'World'\):/)
  assert.match(script, /rim_obj\.lightgroup = 'Rim'/)
  assert.match(script, /key_obj\.lightgroup = 'Key'/)
  assert.match(script, /scene\.world\.lightgroup = 'World'/)
  assert.match(script, /CompositorNodeMixRGB/)
  assert.match(script, /"Key":\s*1\.32/)
  assert.match(script, /"Rim":\s*1\.2/)
  assert.match(script, /"World":\s*0\.64/)

  const tmpPy = join(tmpdir(), `dsh-v29-blender-check-${Date.now()}.py`)
  writeFileSync(tmpPy, script, 'utf8')
  try {
    execFileSync('python3', ['-m', 'py_compile', tmpPy], { stdio: 'pipe' })
  } finally {
    unlinkSync(tmpPy)
  }
})

test('v29 blender defaults omit optional multi-pass blocks for backward compatibility', () => {
  const script = buildBlenderPythonScript({ engine: 'CYCLES', enableCompositor: true }).code
  assert.doesNotMatch(script, /use_pass_cryptomatte_object/)
  assert.doesNotMatch(script, /use_pass_mist/)
  assert.doesNotMatch(script, /lightgroups\.add/)
  assert.doesNotMatch(script, /CompositorNodeMixRGB/)
  assert.doesNotMatch(script, /scene\.view_settings\.look/)
})
