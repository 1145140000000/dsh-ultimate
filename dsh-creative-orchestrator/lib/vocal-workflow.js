/**
 * Professional MV Vocal Workflow (P3).
 * Enforces explicit vocal mode declaration ('imported' | 'synthesized' | 'none'),
 * WAV/FLAC + SRT/ASS/VTT lyric cue alignment, strict capability separation
 * (never masquerading TTS as singing synthesis), and independent 3-way LUFS/True Peak measurement.
 */

import { lstat, readFile, realpath } from 'node:fs/promises'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { runProcess } from './process-supervisor.js'
import { parseSubtitles } from './subtitle-workbench.js'
import { measureAudioQuality } from './audio-quality.js'

export const AUDIO_TRACK_TYPES = Object.freeze(['music', 'vocal', 'dialogue', 'ambience', 'foley', 'sfx'])
export const VOCAL_MODES = Object.freeze(['imported', 'synthesized', 'none'])
const SUPPORTED_VOCAL_EXTS = new Set(['.wav', '.flac', '.mp3', '.aac', '.m4a', '.ogg'])

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

export function checkVocalCapabilities({ externalProviders = null, configuredProviders = {} } = {}) {
  const hasSingProvider = Boolean(configuredProviders?.singingSynthesis?.endpoint)
  const hasTtsProvider = Boolean(configuredProviders?.tts?.endpoint)
  const hasCloneProvider = Boolean(configuredProviders?.voiceCloning?.endpoint)
  const hasSepProvider = Boolean(configuredProviders?.vocalSeparation?.endpoint)
  return {
    tts: {
      status: hasTtsProvider ? 'available' : 'provider-not-configured',
      canSubstituteForSinging: false,
    },
    voiceCloning: {
      status: hasCloneProvider ? 'available' : 'provider-not-configured',
    },
    singingSynthesis: {
      status: hasSingProvider ? 'available' : (externalProviders ? 'provider-not-configured' : 'capability-unavailable'),
      note: 'Ordinary TTS must never be used to impersonate singing synthesis.',
    },
    vocalSeparation: {
      status: hasSepProvider ? 'available' : 'feature-not-supported',
    },
  }
}

export async function importVocalAsset({
  vocalPath,
  lyricsPath = null,
  lyricsText = null,
  lyricsFormat = 'vtt',
  allowedRoots = [],
  projectDurationSec = null,
  trackOffsetSec = 0,
  clipOffsetSec = 0,
  ffprobePath = 'ffprobe',
  processRunner = runProcess,
} = {}) {
  if (!Array.isArray(allowedRoots) || !allowedRoots.length) {
    throw new TypeError('allowedRoots must contain at least one authorized directory')
  }
  if (typeof vocalPath !== 'string' || !vocalPath.trim()) {
    throw new TypeError('vocalPath is required')
  }
  const roots = await Promise.all(allowedRoots.map(r => realpath(resolve(r))))
  const lst = await lstat(resolve(vocalPath))
  if (lst.isSymbolicLink() || !lst.isFile()) throw new Error('vocalPath must be a regular non-symlink file')
  const canonicalVocal = await realpath(resolve(vocalPath))
  if (!roots.some(r => inside(r, canonicalVocal))) throw new Error('vocalPath is outside allowedRoots')
  const ext = extname(canonicalVocal).toLowerCase()
  if (!SUPPORTED_VOCAL_EXTS.has(ext)) throw new Error(`unsupported vocal format: ${ext}`)

  const probe = await processRunner(
    ffprobePath,
    ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,sample_rate,channels', '-of', 'json', canonicalVocal],
    { timeoutMs: 15000, maxOutputBytes: 64 * 1024 }
  )
  const meta = JSON.parse(probe.stdout)
  const aStream = meta.streams?.find(s => s.codec_type === 'audio')
  if (!aStream) throw new Error('vocalPath contains no audio stream')
  const durationSec = Number(meta.format?.duration)
  if (!Number.isFinite(durationSec) || durationSec <= 0) throw new Error('vocalPath has invalid audio duration')
  if (Number.isFinite(projectDurationSec) && trackOffsetSec + durationSec > projectDurationSec + 0.5) {
    // Allowed with warning so caller can trim/align cleanly
  }

  let lyricCues = []
  if (lyricsPath || lyricsText) {
    let rawLyrics = lyricsText
    let fmt = lyricsFormat
    if (lyricsPath) {
      const canonicalLyrics = await realpath(resolve(lyricsPath))
      if (!roots.some(r => inside(r, canonicalLyrics))) throw new Error('lyricsPath is outside allowedRoots')
      rawLyrics = await readFile(canonicalLyrics, 'utf8')
      const lext = extname(canonicalLyrics).toLowerCase().slice(1)
      if (['srt', 'vtt', 'ass'].includes(lext)) fmt = lext
    }
    const parsed = parseSubtitles(rawLyrics, fmt)
    const totalShift = (Number(trackOffsetSec) || 0) + (Number(clipOffsetSec) || 0)
    lyricCues = (parsed.cues || []).map(c => ({
      ...c,
      startSec: Math.max(0, c.startSec + totalShift),
      endSec: Math.max(0, c.endSec + totalShift),
    }))
  }

  return {
    ok: true,
    vocalAsset: {
      path: canonicalVocal,
      format: ext.slice(1),
      codec: aStream.codec_name || null,
      sampleRate: Number(aStream.sample_rate) || null,
      channels: Number(aStream.channels) || null,
      durationSec,
      sizeBytes: lst.size,
      trackOffsetSec: Number(trackOffsetSec) || 0,
      clipOffsetSec: Number(clipOffsetSec) || 0,
    },
    lyricCues,
    cueCount: lyricCues.length,
  }
}

export function buildMvVocalPlan({
  mode = 'none',
  vocalAsset = null,
  lyricCues = [],
  capabilities = null,
} = {}) {
  if (!VOCAL_MODES.includes(mode)) {
    throw new Error(`invalid vocal mode: ${mode} (expected imported | synthesized | none)`)
  }
  if (mode === 'none') {
    return {
      mode: 'none',
      hasVocals: false,
      label: '无人声器乐版',
      declarationComplete: true,
      vocalAsset: null,
      lyricCueCount: Array.isArray(lyricCues) ? lyricCues.length : 0,
      note: '项目明确声明为无人声器乐版；若含歌词字幕，仅作器乐视觉呈现。',
    }
  }
  if (mode === 'synthesized') {
    const capStatus = capabilities?.singingSynthesis?.status || 'capability-unavailable'
    if (capStatus !== 'available') {
      return {
        mode: 'synthesized',
        hasVocals: false,
        label: '歌声合成受阻（能力不可用）',
        declarationComplete: false,
        status: capStatus,
        error: `singingSynthesis is ${capStatus}; ordinary TTS cannot be substituted`,
      }
    }
    return {
      mode: 'synthesized',
      hasVocals: true,
      label: '歌声合成版',
      declarationComplete: true,
      vocalAsset,
      lyricCueCount: Array.isArray(lyricCues) ? lyricCues.length : 0,
    }
  }
  // imported
  if (!vocalAsset?.path) {
    return {
      mode: 'imported',
      hasVocals: false,
      label: '等待人声素材导入',
      declarationComplete: false,
      status: 'awaiting-vocal-asset',
      error: 'imported vocal mode requires a verified vocalAsset',
    }
  }
  return {
    mode: 'imported',
    hasVocals: true,
    label: '真实人声导入版',
    declarationComplete: true,
    vocalAsset,
    lyricCueCount: Array.isArray(lyricCues) ? lyricCues.length : 0,
  }
}

export async function measureMvThreeWayLoudness({
  masterPath,
  musicStemPath = null,
  vocalStemPath = null,
  vocalPlan = { mode: 'none', hasVocals: false, label: '无人声器乐版' },
  allowedRoots = [],
  ffmpegPath = 'ffmpeg',
  ffprobePath = 'ffprobe',
} = {}) {
  if (!masterPath) throw new TypeError('masterPath is required for independent master loudness measurement')
  const master = await measureAudioQuality(masterPath, { allowedRoots, ffmpegPath, ffprobePath })
  const music = musicStemPath
    ? await measureAudioQuality(musicStemPath, { allowedRoots, ffmpegPath, ffprobePath })
    : null
  const vocal = vocalStemPath
    ? await measureAudioQuality(vocalStemPath, { allowedRoots, ffmpegPath, ffprobePath })
    : null

  return {
    ok: true,
    mode: vocalPlan?.mode || 'none',
    hasVocals: Boolean(vocalPlan?.hasVocals),
    label: vocalPlan?.label || '无人声器乐版',
    independentMeasurement: true,
    master,
    music,
    vocal,
  }
}

export function buildSidechainDuckingPlan({
  lyricCues = [],
  vocalIntervals = [],
  duckDb = -4,
  attackSec = 0.08,
  releaseSec = 0.35,
} = {}) {
  const raw = []
  for (const c of Array.isArray(lyricCues) ? lyricCues : []) {
    const s = Number(c?.startSec), e = Number(c?.endSec)
    if (Number.isFinite(s) && Number.isFinite(e) && e > s) raw.push({ startSec: s, endSec: e })
  }
  for (const iv of Array.isArray(vocalIntervals) ? vocalIntervals : []) {
    const s = Number(iv?.startSec), e = Number(iv?.endSec)
    if (Number.isFinite(s) && Number.isFinite(e) && e > s) raw.push({ startSec: s, endSec: e })
  }
  raw.sort((a, b) => a.startSec - b.startSec)
  const merged = []
  for (const iv of raw) {
    const s = Math.max(0, Number((iv.startSec - attackSec).toFixed(3)))
    const e = Number((iv.endSec + releaseSec).toFixed(3))
    const prev = merged[merged.length - 1]
    if (prev && s <= prev.endSec) {
      prev.endSec = Math.max(prev.endSec, e)
    } else {
      merged.push({ startSec: s, endSec: e })
    }
  }
  const safeDuckDb = Math.max(-18, Math.min(-0.5, Number(duckDb) || -4))
  return {
    ok: true,
    duckDb: safeDuckDb,
    linearGain: Number((10 ** (safeDuckDb / 20)).toFixed(4)),
    attackSec,
    releaseSec,
    windows: merged,
  }
}

export function compileFfmpegDuckingFilter(plan = {}) {
  const windows = Array.isArray(plan?.windows) ? plan.windows : []
  const gain = Number(plan?.linearGain) || 0.631
  if (!windows.length) return 'anull'
  const cond = windows.map(w => `between(t,${w.startSec},${w.endSec})`).join('+')
  return `volume=enable='${cond}':volume=${gain}`
}
