/**
 * Deterministic Playwright Capture Plan (`v3.0.56`).
 *
 * Outputs a reproducible CPU-Playwright frame-capture plan (Canvas 2D / DOM
 * rendering intentionally avoids reserving a GPU / T4 instance) with safe,
 * shell-free `ffmpegArgs` for encoding the captured PNG frame sequence.
 */

function finiteNum(val, fallback = 0) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function clamp(val, min, max) {
  const n = Number(val)
  if (n === Infinity) return max
  if (n === -Infinity) return min
  if (!Number.isFinite(n)) return min
  if (n < min) return min
  if (n > max) return max
  return n
}

function sanitizeFilename(value, fallback) {
  const raw = String(value ?? '').trim()
  if (!raw || raw.includes('\0') || /[\r\n]/.test(raw) || raw.startsWith('-')) return fallback
  const cleaned = raw.replace(/[^A-Za-z0-9._/%-]/g, '_')
  if (!cleaned || cleaned.startsWith('-') || cleaned.includes('..')) return fallback
  return cleaned
}

export function buildRenderCapturePlan(options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const durationSec = clamp(finiteNum(opts.durationSec, 8), 0.5, 600)
  const fps = Math.round(clamp(finiteNum(opts.fps, 30), 1, 120))
  const width = Math.round(clamp(finiteNum(opts.width, 1280), 64, 7680))
  const height = Math.round(clamp(finiteNum(opts.height, 720), 64, 4320))
  const totalFrames = Math.max(1, Math.round(durationSec * fps))
  const motionProfile = typeof opts.motionProfile === 'string' && opts.motionProfile.trim()
    ? opts.motionProfile.trim().slice(0, 64)
    : 'kinetic-whip-cut'
  const preset = typeof opts.preset === 'string' && opts.preset.trim()
    ? opts.preset.trim().slice(0, 80)
    : null

  const framePattern = sanitizeFilename(opts.framePattern, 'frames/frame_%05d.png')
  const outputPath = sanitizeFilename(opts.outputPath, 'out/render.mp4')
  const stageFile = sanitizeFilename(opts.stageFile, 'stage.html')

  let cutTimes = []
  if (Array.isArray(opts.shotChain?.cutTimes)) {
    cutTimes = opts.shotChain.cutTimes
      .map(Number)
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= durationSec)
  } else {
    const shots = Math.max(1, Math.min(32, Math.round(durationSec / 2)))
    for (let i = 1; i < shots; i++) {
      cutTimes.push(Number(((i / shots) * durationSec).toFixed(3)))
    }
  }
  const cutFrames = [...new Set(cutTimes.map((t) => Math.min(totalFrames - 1, Math.max(0, Math.round(t * fps)))))].sort((a, b) => a - b)

  const probeCount = Math.min(totalFrames, 5)
  const probeTimestamps = []
  for (let i = 0; i < probeCount; i++) {
    const t = probeCount === 1 ? 0 : (i / (probeCount - 1)) * durationSec
    probeTimestamps.push(Number(t.toFixed(3)))
  }

  const ffmpegArgs = [
    '-y',
    '-framerate', String(fps),
    '-i', framePattern,
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-frames:v', String(totalFrames),
    outputPath,
  ]

  return {
    schema: 'dsh.render-capture-plan.v1',
    captureMode: 'cpu-playwright',
    usesGpu: false,
    chromeHint: 'chrome-linux64/chrome',
    captureQueryHint: '?capture=1',
    stageUrlHint: `${stageFile}?capture=1`,
    preset,
    motionProfile,
    durationSec: Number(durationSec.toFixed(3)),
    fps,
    width,
    height,
    totalFrames,
    framePattern,
    outputPath,
    cutFrames,
    probeTimestamps,
    ffmpegArgs,
  }
}
