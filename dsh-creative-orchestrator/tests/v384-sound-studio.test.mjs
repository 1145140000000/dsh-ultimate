import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  MAX_PREVIEW_GAIN,
  MAX_SHARD_COUNT,
  LOUDNESS_TARGETS,
  TRANSITION_ANCHORS,
  SFX_LIBRARY,
  sanitizeSoundParam,
  validateSfxEntry,
  listSfxLibrary,
  buildSfxPreviewPlan,
  playSfxPreview,
  getScaleFrequencies,
  getChordFrequencies,
  synthesizeKarplusStrong,
  playKarplusPreview,
  validateLoudnessGate,
  validateUpscaleEngine,
  createUpscaleRegistry,
  validateUpscalePlan,
  buildUpscaleShardPlan,
  selectShardsToRerender,
} from '../lib/sound-studio.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PLUGIN_ROOT = join(__dirname, '..')
const REPO_ROOT = join(PLUGIN_ROOT, '..')

test('v384: SFX library, M1/M2/M3 anchors, gain cap, and validation rules', async () => {
  const src = await readFile(join(PLUGIN_ROOT, 'lib', 'sound-studio.js'), 'utf8')
  assert.ok(src.includes('Karplus-Strong'))
  assert.ok(src.includes('2026-12-29'))
  assert.ok(!/https?:\/\/|child_process|execFile|spawn/i.test(src), 'no network/process calls allowed')

  assert.deepEqual(Object.keys(TRANSITION_ANCHORS), ['M1', 'M2', 'M3'])
  assert.ok(SFX_LIBRARY.length >= 5)
  for (const id of ['click', 'toggle', 'confirm', 'whoosh', 'pop']) {
    const item = SFX_LIBRARY.find(s => s.id === id)
    assert.ok(item, `missing sfx ${id}`)
    assert.equal(validateSfxEntry(item).ok, true)
  }
  assert.equal(listSfxLibrary({ category: 'transition' }).length, 1)

  // Gain cap enforced
  const plan = buildSfxPreviewPlan('click', { gain: 5.0, anchor: 'M1' })
  assert.equal(plan.gain, MAX_PREVIEW_GAIN)
  assert.equal(plan.gainCapped, true)
  assert.equal(plan.anchor, 'M1')

  // Safe fallback without AudioContext
  const noAudio = playSfxPreview('pop', { AudioContextImpl: null })
  assert.equal(noAudio.played, false)
  assert.equal(noAudio.reason, 'audio-context-unavailable')

  // Reject out-of-range syncPoint, empty useWhen+avoidWhen, excessive gain
  assert.equal(validateSfxEntry({ id: 'bad1', syncPointSec: 0.5, durationSec: 0.2, useWhen: ['x'], avoidWhen: [], recipe: { gain: 0.3 } }).ok, false)
  assert.equal(validateSfxEntry({ id: 'bad2', syncPointSec: 0.01, durationSec: 0.2, useWhen: [], avoidWhen: [], recipe: { gain: 0.3 } }).ok, false)
  assert.equal(validateSfxEntry({ id: 'bad3', syncPointSec: 0.01, durationSec: 0.2, useWhen: ['x'], avoidWhen: [], recipe: { gain: 1.5 } }).ok, false)
})

test('v384: Karplus-Strong synthesis stays bounded, deterministic, and scale/chord helpers work', async () => {
  const maj = getScaleFrequencies(261.63, 'major')
  assert.equal(maj.length, 7)
  assert.ok(maj[0] < maj[4] && maj[4] < maj[6])
  const min7 = getChordFrequencies(220, 'min7')
  assert.equal(min7.length, 4)
  assert.equal(min7[0], 220)

  const a = synthesizeKarplusStrong({ baseFreq: 220, decay: 0.992, brightness: 0.5, sampleRate: 16000, durationSec: 0.25, seed: 42 })
  const b = synthesizeKarplusStrong({ baseFreq: 220, decay: 0.992, brightness: 0.5, sampleRate: 16000, durationSec: 0.25, seed: 42 })
  assert.equal(a.samples.length, 4000)
  assert.ok(a.peak > 0 && a.peak <= 1)
  assert.deepEqual([...a.samples.slice(0, 64)], [...b.samples.slice(0, 64)])
  for (let i = 0; i < a.samples.length; i++) {
    assert.ok(Number.isFinite(a.samples[i]) && Math.abs(a.samples[i]) <= 1)
  }
  const fb = playKarplusPreview({ baseFreq: 330, sampleRate: 16000, durationSec: 0.1 }, { AudioContextImpl: null })
  assert.equal(fb.played, false)
  assert.equal(fb.reason, 'audio-context-unavailable')
})

test('v384: loudness gate reports pass / fail / not_evaluated honestly', async () => {
  assert.equal(LOUDNESS_TARGETS.integratedLufs, -14)
  assert.equal(LOUDNESS_TARGETS.truePeakDbtp, -1)

  const missing = validateLoudnessGate(null)
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.measured, null)

  const incomplete = validateLoudnessGate({ integratedLufs: -14 })
  assert.equal(incomplete.status, 'not_evaluated')

  const pass = validateLoudnessGate({ integratedLufs: -14.2, truePeakDbtp: -1.4 })
  assert.equal(pass.status, 'pass')
  assert.equal(pass.ok, true)

  const fail = validateLoudnessGate({ integratedLufs: -9.5, truePeakDbtp: -0.2 })
  assert.equal(fail.status, 'fail')
  assert.equal(fail.violations.length, 2)
})

test('v384: upscale engine license gate, shard plan caps, bad-shard rerender, and param sanitization', async () => {
  assert.equal(validateUpscaleEngine({ id: 'e1', kind: 'upscale', licenseStatus: 'unknown' }).ok, false)
  assert.equal(validateUpscaleEngine({ id: 'e2', kind: 'upscale' }).ok, false)
  assert.equal(validateUpscaleEngine({ id: 'e3', kind: 'both', licenseStatus: 'mit' }).ok, true)

  const reg = createUpscaleRegistry()
  assert.throws(() => reg.register({ id: 'bad', kind: 'upscale', licenseStatus: 'unknown' }))
  reg.register({ id: 'good-up', name: 'Local Upscaler', kind: 'upscale', licenseStatus: 'mit' })
  assert.equal(reg.list().length, 1)
  assert.equal(reg.get('good-up')?.bundledWeights, false)

  assert.equal(validateUpscalePlan({ upscale: '8x', interp: '30->60', order: 'upscale-first', shardCount: 4 }).ok, false)
  assert.equal(validateUpscalePlan({ upscale: '2x', interp: '10->120', order: 'upscale-first', shardCount: 4 }).ok, false)
  assert.throws(() => buildUpscaleShardPlan({ totalFrames: MAX_SHARD_COUNT + 10, framesPerShard: 1 }))

  const plan = buildUpscaleShardPlan({ totalFrames: 180, framesPerShard: 60, upscale: '2x', interp: '30->60', order: 'upscale-first' })
  assert.equal(plan.shardCount, 3)
  assert.equal(plan.executionMode, 'plan-only')
  const rerender = selectShardsToRerender(plan, {
    'shard-000': { status: 'ok', receiptHash: 'abc123456789' },
    'shard-001': { status: 'failed', receiptHash: null },
    'shard-002': { status: 'ok', receiptHash: 'def987654321' },
  })
  assert.deepEqual(rerender.toRerender, ['shard-001'])
  assert.deepEqual(rerender.verified, ['shard-000', 'shard-002'])

  const clean = sanitizeSoundParam('ok; background: url(javascript:alert(1)) <script>')
  assert.ok(!clean.includes('javascript:'))
  assert.ok(!clean.includes('url('))
  assert.ok(!clean.includes('<'))
})

test('v384: dashboard mirrors stay byte-identical, include #soundStudioPanel, and zero external CDN', async () => {
  const a = await readFile(join(PLUGIN_ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  const b = await readFile(join(REPO_ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  assert.equal(a, b)
  const panelTpl = await assertPanelTemplate('soundStudioPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  assert.ok(panelTpl.includes('id="soundSfxGrid"'))
  assert.ok(panelTpl.includes('id="ksPreviewBtn"'))
  assert.ok(panelTpl.includes('id="upscalePlanBox"'))
  assert.ok(a.includes('not_evaluated'))
  assert.ok(!/https?:\/\/(?:cdn\.|unpkg\.com|fonts\.googleapis\.com|cdnjs\.)/i.test(a))
})
