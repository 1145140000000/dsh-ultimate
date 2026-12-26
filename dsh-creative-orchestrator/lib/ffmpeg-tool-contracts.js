/**
 * Deterministic FFmpeg Tool Contracts & Agent Render Verbs (`ffmpeg-tool-contracts.js`).
 *
 * Inspired by:
 * - kajisho5/ffmpeg-skill (MIT): machine-readable contracts for local FFmpeg tools (no cloud API).
 * - Ar9av/framesmith: standard agent verbs (check/assets/still/sheet/render) and hashed randomness f(t).
 * - OpenMontage: multi-point pre-delivery self-review checklist before showing output.
 */

export const AGENT_RENDER_VERBS = Object.freeze([
  Object.freeze({ verb: 'check', purpose: '校验 brief、素材路径、时长与运行环境，零渲染开销' }),
  Object.freeze({ verb: 'assets', purpose: '准备并验证音视频/字体/透明图层引用（原地引用优先，避免重复拷贝）' }),
  Object.freeze({ verb: 'still', purpose: '抽取指定关键帧静态图，快速核对构图与排版' }),
  Object.freeze({ verb: 'sheet', purpose: '生成联系表（contact sheet）供 AI 一次视觉审片，再决定是否全量渲染' }),
  Object.freeze({ verb: 'render', purpose: '按确定性时间函数 f(t) 输出最终 MP4/MOV 成片' }),
  Object.freeze({ verb: 'review', purpose: '执行多点自检（ffprobe、响度、黑帧/静音、字幕范围与交付承诺核对）' }),
])

/**
 * Pure 32-bit FNV-1a hashed PRNG returning [0, 1) deterministically for (seedKey, index).
 * Ensures the same brief produces identical procedural randomness across retries/CI.
 */
export function hashFrameRandom(seedKey = 'dsh', index = 0) {
  const input = `${String(seedKey)}::${Number(index)}`
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return (hash >>> 0) / 0x100000000
}

export const PLATFORM_EXPORT_PRESETS = Object.freeze({
  bilibili: Object.freeze({ id: 'bilibili', width: 1920, height: 1080, fps: 60, targetLufs: -14, truePeakDb: -1, crf: 18 }),
  douyin: Object.freeze({ id: 'douyin', width: 1080, height: 1920, fps: 30, targetLufs: -14, truePeakDb: -1, crf: 20 }),
  tiktok: Object.freeze({ id: 'tiktok', width: 1080, height: 1920, fps: 30, targetLufs: -14, truePeakDb: -1, crf: 20 }),
  youtube: Object.freeze({ id: 'youtube', width: 1920, height: 1080, fps: 30, targetLufs: -14, truePeakDb: -1, crf: 18 }),
})

export const FFMPEG_TOOL_CONTRACTS = Object.freeze([
  Object.freeze({
    id: 'trim',
    label: '精确剪裁',
    requiredParams: Object.freeze(['input', 'output', 'startSec', 'durationSec']),
    buildArgs({ input, output, startSec, durationSec }) {
      const start = Math.max(0, Number(startSec))
      const dur = Math.max(0.05, Number(durationSec))
      return ['-y', '-ss', String(start), '-i', String(input), '-t', String(dur), '-c:v', 'libx264', '-c:a', 'aac', String(output)]
    },
  }),
  Object.freeze({
    id: 'reframe',
    label: '比例重构图（居中裁切）',
    requiredParams: Object.freeze(['input', 'output', 'width', 'height']),
    buildArgs({ input, output, width, height }) {
      const w = Math.max(64, Math.round(Number(width)))
      const h = Math.max(64, Math.round(Number(height)))
      const vf = `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1`
      return ['-y', '-i', String(input), '-vf', vf, '-c:a', 'copy', String(output)]
    },
  }),
  Object.freeze({
    id: 'loudnorm',
    label: '响度标准化（-14 LUFS）',
    requiredParams: Object.freeze(['input', 'output']),
    buildArgs({ input, output, targetLufs = -14, truePeakDb = -1, lra = 11 }) {
      const af = `loudnorm=I=${Number(targetLufs)}:TP=${Number(truePeakDb)}:LRA=${Number(lra)}`
      return ['-y', '-i', String(input), '-c:v', 'copy', '-af', af, String(output)]
    },
  }),
  Object.freeze({
    id: 'contact-sheet',
    label: '审片联系表（Contact Sheet）',
    requiredParams: Object.freeze(['input', 'output']),
    buildArgs({ input, output, cols = 4, rows = 3, fps = 0.5, thumbWidth = 480 }) {
      const c = Math.max(1, Math.min(8, Math.round(Number(cols) || 4)))
      const r = Math.max(1, Math.min(8, Math.round(Number(rows) || 3)))
      const tw = Math.max(120, Math.min(960, Math.round(Number(thumbWidth) || 480)))
      const sampleFps = Math.max(0.05, Number(fps) || 0.5)
      const vf = `fps=${sampleFps},scale=${tw}:-1,tile=${c}x${r}`
      return ['-y', '-i', String(input), '-vf', vf, '-frames:v', '1', String(output)]
    },
  }),
  Object.freeze({
    id: 'platform-export',
    label: '平台规格导出',
    requiredParams: Object.freeze(['input', 'output', 'platform']),
    buildArgs({ input, output, platform }) {
      const preset = PLATFORM_EXPORT_PRESETS[String(platform || '').toLowerCase()]
      if (!preset) throw new Error(`unknown platform preset: ${platform}`)
      const vf = `scale=${preset.width}:${preset.height}:force_original_aspect_ratio=increase,crop=${preset.width}:${preset.height},fps=${preset.fps},setsar=1`
      const af = `loudnorm=I=${preset.targetLufs}:TP=${preset.truePeakDb}:LRA=11`
      return [
        '-y', '-i', String(input),
        '-vf', vf,
        '-af', af,
        '-c:v', 'libx264', '-crf', String(preset.crf), '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', '192k',
        '-movflags', '+faststart',
        String(output),
      ]
    },
  }),
])

export function listFfmpegToolContracts() {
  return FFMPEG_TOOL_CONTRACTS.map(({ id, label, requiredParams }) => ({
    id,
    label,
    requiredParams: [...requiredParams],
  }))
}

export function buildFfmpegContractArgs(contractId, params = {}) {
  const contract = FFMPEG_TOOL_CONTRACTS.find(item => item.id === contractId)
  if (!contract) return { ok: false, error: `unknown contract id: ${contractId}` }
  for (const key of contract.requiredParams) {
    const val = params?.[key]
    if (val === undefined || val === null || String(val).trim() === '') {
      return { ok: false, error: `missing required param: ${key}` }
    }
  }
  try {
    const args = contract.buildArgs(params)
    return { ok: true, contractId, command: 'ffmpeg', args, shell: false }
  } catch (error) {
    return { ok: false, error: String(error?.message || error) }
  }
}

export const SELF_REVIEW_CHECKLIST = Object.freeze([
  { id: 'ffprobe-stream', label: 'ffprobe 容器与音视频流完整性校验' },
  { id: 'frame-sampling', label: '关键帧 / Contact Sheet 视觉审片' },
  { id: 'audio-level', label: '响度与真峰值检测（防止无声或爆音）' },
  { id: 'subtitle-sync', label: '字幕时间轴与画面安全区核对' },
  { id: 'delivery-promise', label: '对照用户需求清单核验分辨率/时长/风格' },
])
