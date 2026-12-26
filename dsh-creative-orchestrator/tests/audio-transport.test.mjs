import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudioTransport, commandAudioTransport, getAudioTransportPosition } from '../lib/audio-transport.js'

const base = () => createAudioTransport({ id: 't1', projectId: 'p1', durationSec: 12, sampleRate: 48000, nowMs: 1000 })

test('transport play, tick, pause and resume use caller monotonic clock', () => {
  let state = commandAudioTransport(base(), { action: 'play', nowMs: 1000 })
  assert.equal(state.status, 'playing')
  assert.equal(getAudioTransportPosition(state, 3500), 2.5)
  state = commandAudioTransport(state, { action: 'pause', nowMs: 3500 })
  assert.equal(state.status, 'paused')
  assert.equal(state.positionSec, 2.5)
  state = commandAudioTransport(state, { action: 'play', nowMs: 5000 })
  assert.equal(getAudioTransportPosition(state, 6000), 3.5)
})

test('transport loop wraps deterministically and seek clamps to loop start', () => {
  let state = commandAudioTransport(base(), { action: 'set-loop', nowMs: 1000, loop: { enabled: true, startSec: 2, endSec: 5 } })
  state = commandAudioTransport(state, { action: 'play', nowMs: 1000 })
  assert.equal(state.positionSec, 2)
  assert.equal(getAudioTransportPosition(state, 5500), 3.5)
  state = commandAudioTransport(state, { action: 'seek', nowMs: 5500, positionSec: 9 })
  assert.equal(state.positionSec, 2)
})

test('transport stop resets position and natural end stops at duration', () => {
  let state = commandAudioTransport(base(), { action: 'play', nowMs: 0 })
  state = commandAudioTransport(state, { action: 'tick', nowMs: 13000 })
  assert.equal(state.status, 'stopped')
  assert.equal(state.positionSec, 12)
  state = commandAudioTransport(state, { action: 'stop', nowMs: 13000 })
  assert.equal(state.positionSec, 0)
})

test('transport rejects invalid loop, backwards clock and unsupported action', () => {
  assert.throws(() => commandAudioTransport(base(), { action: 'set-loop', nowMs: 1000, loop: { enabled: true, startSec: 4, endSec: 4 } }), /greater than/)
  const playing = commandAudioTransport(base(), { action: 'play', nowMs: 1000 })
  assert.throws(() => getAudioTransportPosition(playing, 999), /monotonic/)
  assert.throws(() => commandAudioTransport(base(), { action: 'rewind', nowMs: 1000 }), /unsupported/)
})
