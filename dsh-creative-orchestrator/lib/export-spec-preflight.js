const PRESETS = new Set([
  'ultrafast', 'superfast', 'veryfast', 'faster', 'fast',
  'medium', 'slow', 'slower', 'veryslow',
])

const PROFILES = Object.freeze({
  'mp4-h264': Object.freeze({
    container: 'mp4',
    extension: '.mp4',
    videoCodec: 'libx264',
    audioCodec: 'aac',
  }),
  'mp4-h265': Object.freeze({
    container: 'mp4',
    extension: '.mp4',
    videoCodec: 'libx265',
    audioCodec: 'aac',
  }),
  'webm-vp9': Object.freeze({
    container: 'webm',
    extension: '.webm',
    videoCodec: 'libvpx-vp9',
    audioCodec: 'libopus',
  }),
})

function issue(field, code, message, value) {
  const result = { field, code, message }
  if (value !== undefined) result.value = value
  return result
}

function boundedNumber(value, fallback, min, max, field, errors, integer = false) {
  const number = value === undefined ? fallback : Number(value)
  if (
    !Number.isFinite(number) ||
    number < min ||
    number > max ||
    (integer && !Number.isInteger(number))
  ) {
    errors.push(issue(field, 'out_of_range', `${field} must be ${integer ? 'an integer ' : ''}between ${min} and ${max}`, value))
    return undefined
  }
  return integer ? number : Math.floor(number)
}

function result(valid, normalizedSpec, errors, warnings, encoderArgsPreview) {
  return {
    valid,
    normalizedSpec,
    errors,
    warnings,
    encoderArgsPreview,
  }
}

function transcodeEncoderArgs(spec) {
  const args = spec.profile === 'webm-vp9'
    ? ['-c:v', 'libvpx-vp9', '-b:v', '0', '-c:a', 'libopus']
    : [
        '-c:v', spec.videoCodec,
        '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709',
        '-color_primaries', 'bt709',
        '-color_trc', 'bt709',
        '-color_range', 'tv',
        '-movflags', '+faststart',
        '-c:a', spec.audioCodec,
      ]

  args.push('-crf', String(spec.crf))
  if (spec.profile !== 'webm-vp9') {
    args.push('-preset', spec.preset, '-b:a', spec.audioBitrate)
  }
  return args
}

function finalizeEncoderArgs(spec) {
  const args = [
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709',
    '-color_range', 'tv',
    '-movflags', '+faststart',
  ]
  if (spec.hasAudio) {
    args.push('-c:a', 'aac', '-ar', '48000', '-b:a', '192k')
  } else {
    args.push('-an')
  }
  return args
}

export function preflightTranscodeExportSpec(input = {}) {
  const errors = []
  const warnings = []
  const profile = input.profile === undefined ? 'mp4-h264' : input.profile
  const selected = PROFILES[profile]

  if (!selected) {
    errors.push(issue('profile', 'unsupported_value', `unsupported transcode profile: ${profile}`, profile))
  }

  const crf = boundedNumber(
    input.crf,
    profile === 'webm-vp9' ? 32 : 20,
    0, 51, 'crf', errors,
  )
  const maxWidth = boundedNumber(input.maxWidth, 1920, 64, 7680, 'maxWidth', errors)
  const maxHeight = boundedNumber(input.maxHeight, 1080, 64, 4320, 'maxHeight', errors)
  const preset = input.preset === undefined ? 'medium' : input.preset
  if (typeof preset !== 'string' || !PRESETS.has(preset)) {
    errors.push(issue('preset', 'unsupported_value', 'unsupported encoder preset', preset))
  }

  const audioBitrate = input.audioBitrate === undefined ? '192k' : input.audioBitrate
  if (typeof audioBitrate !== 'string' || !/^([6-9]\d|[1-3]\d\d)k$/.test(audioBitrate)) {
    errors.push(issue('audioBitrate', 'invalid_format', 'audioBitrate must be a safe bitrate such as 128k or 192k', audioBitrate))
  }

  if (selected && input.container !== undefined && input.container !== selected.container) {
    errors.push(issue('container', 'profile_mismatch', `profile ${profile} requires container ${selected.container}`, input.container))
  }
  if (selected && input.videoCodec !== undefined && input.videoCodec !== selected.videoCodec) {
    errors.push(issue('videoCodec', 'profile_mismatch', `profile ${profile} requires video codec ${selected.videoCodec}`, input.videoCodec))
  }
  if (selected && input.audioCodec !== undefined && input.audioCodec !== selected.audioCodec) {
    errors.push(issue('audioCodec', 'profile_mismatch', `profile ${profile} requires audio codec ${selected.audioCodec}`, input.audioCodec))
  }

  const normalizedSpec = {
    operation: 'transcode',
    profile,
    container: selected?.container ?? null,
    extension: selected?.extension ?? null,
    videoCodec: selected?.videoCodec ?? null,
    audioCodec: selected?.audioCodec ?? null,
    crf,
    preset: typeof preset === 'string' && PRESETS.has(preset) ? preset : null,
    maxWidth,
    maxHeight,
    audioBitrate: typeof audioBitrate === 'string' && /^([6-9]\d|[1-3]\d\d)k$/.test(audioBitrate)
      ? audioBitrate
      : null,
  }

  const valid = errors.length === 0
  return result(
    valid,
    normalizedSpec,
    errors,
    warnings,
    valid ? transcodeEncoderArgs(normalizedSpec) : [],
  )
}

export function preflightFinalizeExportSpec(input = {}) {
  const errors = []
  const warnings = []
  const hasAudio = Boolean(input.audioPath)
  const normalizedSpec = {
    operation: 'finalize',
    container: 'mp4',
    videoCodec: 'libx264',
    preset: 'medium',
    crf: 18,
    pixelFormat: 'yuv420p',
    audioCodec: hasAudio ? 'aac' : null,
    audioBitrate: hasAudio ? '192k' : null,
    audioSampleRate: hasAudio ? 48000 : null,
    hasAudio,
  }
  return result(
    true,
    normalizedSpec,
    errors,
    warnings,
    finalizeEncoderArgs(normalizedSpec),
  )
}
