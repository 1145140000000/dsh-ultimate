import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveVideoStylePreset, resolveAnimationPreset } from '../lib/video-presets.js'
import { buildProResMasterCommand } from '../lib/pro-video-pipeline.js'
import { loadMotionLibraryBundle, bootstrapMotionLibraries } from '../lib/motion-libs.js'
import { evaluateMotionRecipe, evaluateAeEffectFrame } from '../lib/ae-motion-fx.js'
import { compileBeatLockedPostFxFilter, buildSmooth3dCameraFollowTrack } from '../lib/keyframe-curves.js'
import { listCraftGuides, buildVideoProductionSpec } from '../lib/code-video-craft.js'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

test('v344 video-timeline-renderer guards atempo while loops against Infinity/NaN/0', () => {
  const src = readFileSync(resolve(__dirname, '../lib/video-timeline-renderer.js'), 'utf8')
  assert.ok(src.includes('if(!Number.isFinite(tempo)||tempo<=0)throw new Error'))
  assert.ok(src.includes('while(tempo>2.000001&&tempoFilters.length<64)'))
  assert.ok(src.includes('while(tempo<0.499999&&tempoFilters.length<64)'))
})

test('v344 video-presets rejects Object.prototype keys cleanly', () => {
  const s = resolveVideoStylePreset('toString')
  assert.equal(s.ok, false)
  const a = resolveAnimationPreset('constructor')
  assert.equal(a.ok, false)
})

test('v344 pro-video-pipeline falls back safely on Object.prototype profile keys', () => {
  const cmd = buildProResMasterCommand({ profile: 'toString' })
  assert.equal(cmd.ok, true)
  assert.equal(cmd.profile, '422-hq')
})

test('v344 motion-libs rejects Object.prototype library IDs', async () => {
  await assert.rejects(() => loadMotionLibraryBundle('toString'), /Unknown motion library/)
  const tmpLibs = mkdtempSync(resolve(tmpdir(), 'dsh-v344-libs-'))
  try {
    const res = await bootstrapMotionLibraries({
      ids: ['constructor'],
      libsDir: tmpLibs,
      fetchFn: async () => { throw new Error('must not be called') },
    })
    assert.equal(res.results[0].ok, false)
  } finally {
    rmSync(tmpLibs, { recursive: true, force: true })
  }
})

test('v344 ae-motion-fx rejects Object.prototype recipe/effect IDs', () => {
  assert.throws(() => evaluateMotionRecipe('toString', 0.5), /unknown motion recipe/)
  assert.throws(() => evaluateAeEffectFrame('constructor', 0.5), /unknown AE effect/)
})

test('v344 keyframe-curves and code-video-craft reject Object.prototype keys', () => {
  const filter = compileBeatLockedPostFxFilter({ colorCurvePreset: 'toString', enableVignette: false })
  assert.equal(filter.includes('function toString'), false)

  const sample = buildSmooth3dCameraFollowTrack(
    [{ timeSec: 0, x: 0 }, { timeSec: 1, x: 10 }],
    { curve: 'constructor' },
  )
  assert.equal(Number.isFinite(sample(0.5).x), true)

  const guide = listCraftGuides('toString')
  assert.equal(guide.ok, false)
  const spec = buildVideoProductionSpec({ idea: 'test', craftType: 'constructor' })
  assert.equal(spec.ok, true)
  assert.equal(spec.specMarkdown.includes('motion-graphics'), true)
})
