import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_SFX_LAYERS,
  SFX_CUE_RECIPES,
  normalizeSfxCueSpec,
  placeSfxEventsOnBeats,
} from '../lib/sfx-foley-director.js'
import { REFERENCE_DESIGN_SOURCES } from '../lib/aesthetic-search-guide.js'

test('normalizeSfxCueSpec clamps untrusted params and caps layer count at 8', () => {
  const layers = Array.from({ length: 12 }, () => ({ type: 'tone', freqHz: 99999, gain: 5, attackMs: -10, decayMs: 99999 }))
  const normalized = normalizeSfxCueSpec({ id: 'bad@id!!', layers })
  assert.equal(normalized.ok, true)
  assert.equal(normalized.layerCount, MAX_SFX_LAYERS)
  assert.equal(normalized.id, 'badid')
  assert.equal(normalized.layers[0].freqHz, 18000)
  assert.equal(normalized.layers[0].gain, 1)
  assert.equal(normalized.layers[0].attackMs, 0)
  assert.equal(normalized.layers[0].decayMs, 10000)
  assert.ok(Object.keys(SFX_CUE_RECIPES).length >= 8)
})

test('placeSfxEventsOnBeats converts to exact frames, applies 60ms cooldown, and computes stereo pan', () => {
  const res = placeSfxEventsOnBeats({
    beatTimesSec: [1.0, 1.02, 1.5, 2.0],
    fps: 30,
    cueId: 'impact-hit',
    cooldownMs: 60,
    xRatio: 0.75,
  })
  assert.equal(res.ok, true)
  assert.equal(res.placedCount, 3)
  assert.equal(res.skippedByCooldown, 1)
  assert.equal(res.events[0].frame, 30)
  assert.equal(res.events[0].pan, 0.5)
  assert.ok(res.honestyNotice.includes('AI 无法直接听音'))
})

test('aesthetic-search-guide registers Phase 14 audio and color repos', () => {
  for (const domain of [
    'github.com/owoevan-dev/sfx-skill',
    'github.com/eakbulut/foley',
    'github.com/CyberTimon/RapidRAW',
  ]) {
    assert.ok(REFERENCE_DESIGN_SOURCES.some(r => r.domain === domain), domain)
  }
})
