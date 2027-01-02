import test from 'node:test'
import assert from 'node:assert/strict'
import { measurePostRenderLoudness } from '../lib/registrars/audio-project-tools.js'

test('post-render loudness measurement returns the measurement unchanged', async () => {
  const expected = {
    ok: true,
    status: 'measured',
    measurement: { integratedLufs: -16.2, truePeakDbtp: -1.1 },
    modifiedSource: false,
  }
  const calls = []
  const result = await measurePostRenderLoudness(async (filePath, options) => {
    calls.push({ filePath, options })
    return expected
  }, '/media/render.wav', { allowedRoots: ['/media'] })

  assert.equal(result, expected)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].filePath, '/media/render.wav')
  assert.deepEqual(calls[0].options, { allowedRoots: ['/media'] })
})

test('post-render loudness measurement failure is non-fatal and marks source unmodified', async () => {
  const result = await measurePostRenderLoudness(async () => {
    throw new Error('FFmpeg loudnorm measurement failed')
  }, '/media/render.wav', { allowedRoots: ['/media'] })

  assert.equal(result.ok, false)
  assert.equal(result.status, 'unavailable')
  assert.match(result.error, /FFmpeg loudnorm measurement failed/)
  assert.equal(result.modifiedSource, false)
})

test('post-render loudness measurement failure bounds the returned error message', async () => {
  const result = await measurePostRenderLoudness(async () => {
    throw new Error('x'.repeat(800))
  }, '/media/render.wav', {})

  assert.equal(result.error.length, 500)
  assert.equal(result.modifiedSource, false)
})
