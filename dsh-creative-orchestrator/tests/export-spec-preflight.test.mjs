
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  preflightTranscodeExportSpec,
  preflightFinalizeExportSpec,
} from '../lib/export-spec-preflight.js'

function errorFields(result) {
  return result.errors.map(item => item.field)
}

test('transcode default spec preserves the mp4-h264 encoder defaults', () => {
  const result = preflightTranscodeExportSpec()

  assert.equal(result.valid, true)
  assert.deepEqual(result.errors, [])
  assert.deepEqual(result.warnings, [])
  assert.deepEqual(result.normalizedSpec, {
    operation: 'transcode',
    profile: 'mp4-h264',
    container: 'mp4',
    extension: '.mp4',
    videoCodec: 'libx264',
    audioCodec: 'aac',
    crf: 20,
    preset: 'medium',
    maxWidth: 1920,
    maxHeight: 1080,
    audioBitrate: '192k',
  })
  assert.deepEqual(result.encoderArgsPreview, [
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709',
    '-color_range', 'tv',
    '-movflags', '+faststart',
    '-c:a', 'aac',
    '-crf', '20',
    '-preset', 'medium',
    '-b:a', '192k',
  ])
})

test('all transcode profiles normalize to their matching container and codecs', () => {
  const h264 = preflightTranscodeExportSpec({ profile: 'mp4-h264' })
  const h265 = preflightTranscodeExportSpec({ profile: 'mp4-h265' })
  const vp9 = preflightTranscodeExportSpec({ profile: 'webm-vp9' })

  assert.equal(h264.normalizedSpec.container, 'mp4')
  assert.equal(h264.normalizedSpec.videoCodec, 'libx264')
  assert.equal(h264.normalizedSpec.extension, '.mp4')

  assert.equal(h265.normalizedSpec.container, 'mp4')
  assert.equal(h265.normalizedSpec.videoCodec, 'libx265')
  assert.equal(h265.normalizedSpec.extension, '.mp4')

  assert.equal(vp9.normalizedSpec.container, 'webm')
  assert.equal(vp9.normalizedSpec.videoCodec, 'libvpx-vp9')
  assert.equal(vp9.normalizedSpec.audioCodec, 'libopus')
  assert.equal(vp9.normalizedSpec.extension, '.webm')
  assert.deepEqual(vp9.encoderArgsPreview, [
    '-c:v', 'libvpx-vp9',
    '-b:v', '0',
    '-c:a', 'libopus',
    '-crf', '32',
  ])
})

test('explicit transcode values are retained after legacy normalization', () => {
  const result = preflightTranscodeExportSpec({
    profile: 'mp4-h264',
    crf: 19.8,
    preset: 'slow',
    maxWidth: 1280.9,
    maxHeight: 720.9,
    audioBitrate: '256k',
  })

  assert.equal(result.valid, true)
  assert.equal(result.normalizedSpec.crf, 19)
  assert.equal(result.normalizedSpec.preset, 'slow')
  assert.equal(result.normalizedSpec.maxWidth, 1280)
  assert.equal(result.normalizedSpec.maxHeight, 720)
  assert.equal(result.normalizedSpec.audioBitrate, '256k')
  assert.deepEqual(result.encoderArgsPreview.slice(-6), [
    '-crf', '19',
    '-preset', 'slow',
    '-b:a', '256k',
  ].slice(-6))
})

test('CRF boundaries are accepted and out-of-range values are field errors', () => {
  for (const crf of [0, 51]) {
    const result = preflightTranscodeExportSpec({ crf })
    assert.equal(result.valid, true)
    assert.equal(result.normalizedSpec.crf, crf)
  }

  for (const crf of [-1, 52, Number.NaN, Number.POSITIVE_INFINITY]) {
    const result = preflightTranscodeExportSpec({ crf })
    assert.equal(result.valid, false)
    assert.ok(errorFields(result).includes('crf'))
    assert.deepEqual(result.encoderArgsPreview, [])
  }
})

test('dimension boundaries are accepted and invalid dimensions identify their fields', () => {
  const valid = preflightTranscodeExportSpec({
    maxWidth: 64,
    maxHeight: 64,
  })
  assert.equal(valid.valid, true)

  const upper = preflightTranscodeExportSpec({
    maxWidth: 7680,
    maxHeight: 4320,
  })
  assert.equal(upper.valid, true)

  const invalid = preflightTranscodeExportSpec({
    maxWidth: 63,
    maxHeight: 4321,
  })
  assert.equal(invalid.valid, false)
  assert.ok(errorFields(invalid).includes('maxWidth'))
  assert.ok(errorFields(invalid).includes('maxHeight'))
})

test('invalid profile, preset and audio bitrate produce independent field errors', () => {
  const result = preflightTranscodeExportSpec({
    profile: 'avi-mpeg4',
    preset: 'turbo',
    audioBitrate: '12k',
  })

  assert.equal(result.valid, false)
  assert.ok(errorFields(result).includes('profile'))
  assert.ok(errorFields(result).includes('preset'))
  assert.ok(errorFields(result).includes('audioBitrate'))
  assert.deepEqual(result.encoderArgsPreview, [])
})

test('container and codec conflicts are reported against the conflicting fields', () => {
  const result = preflightTranscodeExportSpec({
    profile: 'mp4-h264',
    container: 'webm',
    videoCodec: 'libvpx-vp9',
    audioCodec: 'libopus',
  })

  assert.equal(result.valid, false)
  assert.ok(errorFields(result).includes('container'))
  assert.ok(errorFields(result).includes('videoCodec'))
  assert.ok(errorFields(result).includes('audioCodec'))
  assert.deepEqual(result.encoderArgsPreview, [])
})

test('finalize without audio preserves the fixed video encoder settings', () => {
  const result = preflightFinalizeExportSpec()

  assert.equal(result.valid, true)
  assert.deepEqual(result.errors, [])
  assert.deepEqual(result.warnings, [])
  assert.deepEqual(result.normalizedSpec, {
    operation: 'finalize',
    container: 'mp4',
    videoCodec: 'libx264',
    preset: 'medium',
    crf: 18,
    pixelFormat: 'yuv420p',
    audioCodec: null,
    audioBitrate: null,
    audioSampleRate: null,
    hasAudio: false,
  })
  assert.deepEqual(result.encoderArgsPreview, [
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709',
    '-color_range', 'tv',
    '-movflags', '+faststart',
    '-an',
  ])
})

test('finalize with audio preserves AAC 192k at 48kHz', () => {
  const result = preflightFinalizeExportSpec({
    audioPath: '/media/music.wav',
  })

  assert.equal(result.valid, true)
  assert.equal(result.normalizedSpec.hasAudio, true)
  assert.equal(result.normalizedSpec.audioCodec, 'aac')
  assert.equal(result.normalizedSpec.audioBitrate, '192k')
  assert.equal(result.normalizedSpec.audioSampleRate, 48000)
  assert.deepEqual(result.encoderArgsPreview.slice(-6), [
    '-c:a', 'aac',
    '-ar', '48000',
    '-b:a', '192k',
  ])
})

test('preflight is pure and does not start an encoder process', () => {
  const h264 = preflightTranscodeExportSpec({ profile: 'mp4-h264' })
  const finalize = preflightFinalizeExportSpec({ audioPath: '/media/music.wav' })

  assert.equal(h264.valid, true)
  assert.equal(finalize.valid, true)
  assert.ok(Array.isArray(h264.encoderArgsPreview))
  assert.ok(Array.isArray(finalize.encoderArgsPreview))
})

