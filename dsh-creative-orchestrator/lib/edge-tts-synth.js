/**
 * Edge-TTS Character Voiceover & Multi-Speaker Dialogue Synthesizer.
 *
 * Wraps the local `edge-tts` CLI (free, no API key required) to synthesize
 * single-line narration or multi-character dialogue tracks for ChatDramaStage
 * and 4-Act Story videos, with graceful fallback when `edge-tts` is not installed.
 */

import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'

const execFileAsync = promisify(execFile)

export const EDGE_TTS_VOICES = Object.freeze({
  GPT: 'zh-CN-YunxiNeural',
  Gemini: 'zh-CN-XiaoxiaoNeural',
  GLM: 'zh-CN-XiaomoNeural',
  DeepSeek: 'zh-CN-XiaoyiNeural',
  Claude: 'zh-CN-YunyangNeural',
  Qwen: 'zh-CN-XiaohanNeural',
  Grok: 'zh-CN-YunjianNeural',
  narrator: 'zh-CN-YunxiNeural',
})

export function resolveEdgeTtsVoice(speaker = 'narrator', voiceOverride = null) {
  if (voiceOverride && typeof voiceOverride === 'string' && voiceOverride.trim()) {
    return voiceOverride.trim()
  }
  const key = Object.keys(EDGE_TTS_VOICES).find(k => k.toLowerCase() === String(speaker || '').trim().toLowerCase())
  return key ? EDGE_TTS_VOICES[key] : EDGE_TTS_VOICES.narrator
}

export async function synthesizeEdgeTts({
  text,
  outputPath,
  speaker = 'narrator',
  voice = null,
  rate = '+0%',
  pitch = '+0Hz',
  edgeTtsBin = process.env.DSH_EDGE_TTS_BIN || 'edge-tts',
} = {}) {
  const cleanText = String(text || '').trim()
  if (!cleanText) return { ok: false, code: 'empty-text', error: 'text is required for Edge-TTS synthesis' }
  if (!outputPath) return { ok: false, code: 'missing-output', error: 'outputPath is required' }

  const resolvedVoice = resolveEdgeTtsVoice(speaker, voice)
  await mkdir(dirname(outputPath), { recursive: true })
  try {
    await execFileAsync(edgeTtsBin, [
      '--voice', resolvedVoice,
      '--rate', String(rate || '+0%'),
      '--pitch', String(pitch || '+0Hz'),
      '--text', cleanText,
      '--write-media', String(outputPath),
    ], { timeout: 30000 })
    return { ok: true, outputPath, voice: resolvedVoice, speaker, textLength: cleanText.length }
  } catch (err) {
    return {
      ok: false,
      code: err.code === 'ENOENT' ? 'binary-missing' : 'tts-failed',
      voice: resolvedVoice,
      speaker,
      error: err.code === 'ENOENT' ? '未检测到 edge-tts，请先运行 pip install edge-tts' : String(err.stderr || err.message || err),
    }
  }
}

export async function synthesizeDialogueAudio({
  lines = [],
  outputPath,
  ffmpegBin = process.env.DSH_FFMPEG_PATH || 'ffmpeg',
  edgeTtsBin = process.env.DSH_EDGE_TTS_BIN || 'edge-tts',
} = {}) {
  const validLines = Array.isArray(lines) ? lines.filter(l => l && String(l.text || '').trim()) : []
  if (!validLines.length) return { ok: false, code: 'empty-lines', error: 'lines array with text is required' }
  if (!outputPath) return { ok: false, code: 'missing-output', error: 'outputPath is required' }

  const tmp = await mkdtemp(join(tmpdir(), 'dsh-tts-'))
  try {
    const partPaths = []
    for (let i = 0; i < validLines.length; i++) {
      const item = validLines[i]
      const partPath = join(tmp, `line_${String(i).padStart(3, '0')}.mp3`)
      const res = await synthesizeEdgeTts({
        text: item.text,
        outputPath: partPath,
        speaker: item.speaker || 'narrator',
        voice: item.voice || null,
        rate: item.rate || '+0%',
        edgeTtsBin,
      })
      if (!res.ok) return { ...res, failedLineIndex: i }
      partPaths.push(partPath)
    }

    const listPath = join(tmp, 'concat.txt')
    await writeFile(listPath, partPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'), 'utf8')
    await mkdir(dirname(outputPath), { recursive: true })
    await execFileAsync(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c:a', 'aac', '-b:a', '160k', String(outputPath)], { timeout: 45000 })
    return { ok: true, outputPath, lineCount: validLines.length, voicesUsed: [...new Set(validLines.map(l => resolveEdgeTtsVoice(l.speaker, l.voice)))] }
  } catch (err) {
    return { ok: false, code: 'concat-failed', error: String(err.stderr || err.message || err) }
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => {})
  }
}
