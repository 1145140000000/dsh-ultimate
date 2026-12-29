import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { synthesizeBeatAudio, buildRichFallbackBgmOptions } from '../lib/procedural-beat-synth.js'
import { buildMicroShotPlan } from '../lib/micro-shot-director.js'
import { buildTwelvePrinciplesSpec } from '../lib/animation-principles.js'
import { buildWordTimedCaptions } from '../lib/caption-style-presets.js'
import { resolveTransitionConflictPolicy } from '../lib/ae-smooth-transitions.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

test('v345 index.js hardens /asset and /studio-api proxy routes against traversal, null bytes, and backslashes', () => {
  const src = readFileSync(resolve(__dirname, '../index.js'), 'utf8')
  assert.ok(src.includes("file.includes('\\0') || file.includes('\\\\')"))
  assert.ok(src.includes('targetUrl.origin !== baseUrl.origin || !targetUrl.pathname.startsWith(\'/api/studio/\')'))
})

test('v345 procedural-beat-synth guards Object.prototype mood and clamps Infinity durationSec/sampleRate', () => {
  const wav = synthesizeBeatAudio({
    mood: 'toString',
    durationSec: Infinity,
    sampleRate: Infinity,
    bpm: Infinity,
  })
  assert.ok(wav && wav.wavBuffer && wav.wavBuffer.length > 44)
  assert.equal(Number.isFinite(wav.durationSec), true)

  const fb = buildRichFallbackBgmOptions({ mood: 'constructor', durationSec: Infinity })
  assert.equal(fb.mood, 'guzheng-cyber')
  assert.equal(fb.durationSec, 15)
})

test('v345 micro-shot-director, animation-principles, caption-style-presets, and ae-smooth-transitions block Object.prototype keys', () => {
  const shots = buildMicroShotPlan({ topic: 'demo', durationSec: 4, palette: 'toString' })
  assert.equal(shots.ok, true)

  const spec = buildTwelvePrinciplesSpec('constructor')
  assert.equal(spec.profile, 'editorial-cinema')

  const cap = buildWordTimedCaptions({ text: 'hello', preset: 'toString' })
  assert.ok(cap)

  const trans = resolveTransitionConflictPolicy({ transitionId: 'toString', preferSmoothAe: true })
  assert.equal(trans.conflictDetected, false)
})
