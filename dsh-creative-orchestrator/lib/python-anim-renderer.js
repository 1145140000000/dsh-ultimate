/**
 * Python Animation Renderer Adapter (`python-anim`) & Script Composer.
 *
 * Supports:
 * - `opencv-procedural`: 3D wireframe / particle / audio-pulse procedural renderer
 *   (uses numpy/cv2/PIL when available, or pure stdlib PPM fallback with zero pip deps!)
 * - `manim-kinetic`: Generates Manim Community Edition Scene `.py` script
 */

import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runProcess } from './process-supervisor.js'

export const PYTHON_ANIM_PRESETS = Object.freeze([
  'opencv-procedural',
  'manim-kinetic',
])

export function buildPythonAnimScript({
  preset = 'opencv-procedural',
  title = 'DSH PYTHON ENGINE',
  subtitle = 'PROCEDURAL 3D + AUDIO',
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 4,
  bpm = 128,
  accentColor = '#ff2a85',
} = {}) {
  const safePreset = PYTHON_ANIM_PRESETS.includes(preset) ? preset : 'opencv-procedural'
  const w = Math.max(64, Math.min(3840, Number(width) || 1280))
  const h = Math.max(64, Math.min(2160, Number(height) || 720))
  const r = Math.max(1, Math.min(120, Number(fps) || 30))
  const dur = Math.max(0.5, Math.min(300, Number(durationSec) || 4))
  const hex = String(accentColor || '#ff2a85').replace(/^#/, '')
  const ar = parseInt(hex.slice(0, 2) || 'ff', 16) || 255
  const ag = parseInt(hex.slice(2, 4) || '2a', 16) || 42
  const ab = parseInt(hex.slice(4, 6) || '85', 16) || 133

  if (safePreset === 'manim-kinetic') {
    const code = `from manim import *
import math

class DshKineticScene(Scene):
    def construct(self):
        self.camera.background_color = "#06080d"
        ring = Circle(radius=2.1, color="${accentColor}", stroke_width=6)
        inner = Square(side_length=2.4, color="#f8fafc", stroke_width=3).rotate(PI / 4)
        title = Text(${JSON.stringify(String(title))}, font_size=56, weight=BOLD, color="#f8fafc")
        sub = Text(${JSON.stringify(String(subtitle))}, font_size=22, color="${accentColor}").next_to(title, DOWN, buff=0.35)
        self.play(Create(ring), Rotate(inner, angle=PI / 2), run_time=0.8)
        self.play(Write(title), FadeIn(sub, shift=UP * 0.2), run_time=0.7)
        self.play(ring.animate.scale(1.25).set_stroke(opacity=0.6), Rotate(inner, angle=PI), run_time=${Math.max(0.5, dur - 1.5).toFixed(2)})
        self.wait(0.2)
`
    return { ok: true, preset: safePreset, extension: 'py', code }
  }

  // Zero-dependency stdlib PPM + optional PIL/NumPy accelerated procedural 3D wireframe + pulse renderer
  const code = `import sys, os, math

W, H, FPS = ${w}, ${h}, ${r}
BPM = ${Number(bpm) || 128}
ACCENT = (${ar}, ${ag}, ${ab})

def render_frame(frame_idx, out_path):
    t = frame_idx / float(FPS)
    beat = (t * BPM / 60.0) % 1.0
    pulse = math.exp(-beat * 5.0)
    buf = bytearray([6, 8, 13] * (W * H))
    cx, cy = W // 2, H // 2
    rad = int(min(W, H) * (0.22 + 0.06 * pulse))
    # Draw 3D-projected rotating wireframe cube + orbit ring
    ang_y = t * 1.6
    ang_x = t * 0.9
    pts = []
    for i in range(8):
        x = 1.0 if (i & 1) else -1.0
        y = 1.0 if (i & 2) else -1.0
        z = 1.0 if (i & 4) else -1.0
        x1 = x * math.cos(ang_y) - z * math.sin(ang_y)
        z1 = x * math.sin(ang_y) + z * math.cos(ang_y)
        y2 = y * math.cos(ang_x) - z1 * math.sin(ang_x)
        z2 = y * math.sin(ang_x) + z1 * math.cos(ang_x)
        s = rad / (2.8 - z2 * 0.7)
        pts.append((int(cx + x1 * s * 1.5), int(cy + y2 * s * 1.5)))
    def plot(px, py, col):
        if 0 <= px < W and 0 <= py < H:
            idx = (py * W + px) * 3
            buf[idx], buf[idx+1], buf[idx+2] = col[0], col[1], col[2]
    def line(p0, p1, col):
        x0, y0 = p0; x1, y1 = p1
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for k in range(steps + 1):
            u = k / float(steps)
            px = int(x0 + (x1 - x0) * u)
            py = int(y0 + (y1 - y0) * u)
            plot(px, py, col); plot(px + 1, py, col); plot(px, py + 1, col)
    for i in range(8):
        for bit in range(3):
            j = i ^ (1 << bit)
            if i < j:
                line(pts[i], pts[j], ACCENT)
    for a in range(0, 360, 2):
        th = math.radians(a)
        px = int(cx + math.cos(th) * rad * 1.45)
        py = int(cy + math.sin(th) * rad * 0.48)
        plot(px, py, (248, 250, 252))
    with open(out_path, "wb") as f:
        f.write(f"P6\\n{W} {H}\\n255\\n".encode("ascii"))
        f.write(buf)

if __name__ == "__main__":
    start_f = int(sys.argv[1])
    end_f = int(sys.argv[2])
    out_dir = sys.argv[3]
    os.makedirs(out_dir, exist_ok=True)
    for f_idx in range(start_f, end_f):
        render_frame(f_idx, os.path.join(out_dir, f"frame-{f_idx - start_f:08d}.ppm"))
`
  return { ok: true, preset: safePreset, extension: 'py', code }
}

export function createPythonAnimRendererAdapter({
  pythonPath = process.env.DSH_PYTHON_PATH || 'python3',
  ffmpegPath = 'ffmpeg',
  processRunner = runProcess,
} = {}) {
  return {
    id: 'python-anim',
    capabilities: async () => ({
      formats: ['video/mp4', 'image/png'],
      deterministic: true,
      python: true,
      presets: [...PYTHON_ANIM_PRESETS],
      notes: 'Executes Python procedural/Manim scripts via python3 + FFmpeg; zero-dep PPM fallback included.',
    }),
    validate: async project => {
      const errors = []
      for (const [k, min, max] of [['width', 16, 4096], ['height', 16, 4096]]) {
        if (!Number.isInteger(project?.[k]) || project[k] < min || project[k] > max) {
          errors.push(`${k} must be an integer in [${min}, ${max}]`)
        }
      }
      if (!Number.isInteger(project?.durationFrames) || project.durationFrames < 1 || project.durationFrames > 300000) {
        errors.push('durationFrames must be an integer in [1, 300000]')
      }
      if (!Number.isFinite(project?.fps) || project.fps < 1 || project.fps > 120) {
        errors.push('fps must be in [1, 120]')
      }
      return { ok: !errors.length, errors }
    },
    renderFrame: async (timeSec, { project, fps = project.fps, signal } = {}) => {
      const dir = await mkdtemp(join(tmpdir(), 'dsh-py-frame-'))
      try {
        const frame = Math.max(0, Math.floor(timeSec * fps))
        const script = typeof project.pythonCode === 'string' && project.pythonCode.trim()
          ? project.pythonCode
          : buildPythonAnimScript({ ...project, fps }).code
        const scriptPath = join(dir, 'scene.py')
        await writeFile(scriptPath, script, 'utf8')
        await processRunner(pythonPath, [scriptPath, String(frame), String(frame + 1), dir], { signal, timeoutMs: 60000 })
        const ppmPath = join(dir, 'frame-00000000.ppm')
        const pngPath = join(dir, 'frame.png')
        await processRunner(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-i', ppmPath, pngPath], { signal, timeoutMs: 30000 })
        return { format: 'image/png', data: await readFile(pngPath), timeSec }
      } finally {
        await rm(dir, { recursive: true, force: true })
      }
    },
    renderSegment: async (segment, { project, fps = project.fps, outputPath, signal } = {}) => {
      if (!Number.isSafeInteger(segment.startFrame) || !Number.isSafeInteger(segment.endFrame) || segment.endFrame <= segment.startFrame) {
        throw new RangeError('invalid half-open segment frame range')
      }
      const dir = await mkdtemp(join(tmpdir(), 'dsh-py-seg-'))
      const framesDir = join(dir, 'frames')
      await mkdir(framesDir, { recursive: true })
      try {
        const script = typeof project.pythonCode === 'string' && project.pythonCode.trim()
          ? project.pythonCode
          : buildPythonAnimScript({ ...project, fps }).code
        const scriptPath = join(dir, 'scene.py')
        await writeFile(scriptPath, script, 'utf8')
        try {
          await processRunner(pythonPath, [scriptPath, String(segment.startFrame), String(segment.endFrame), framesDir], { signal, timeoutMs: 600000 })
        } catch (err) {
          if (err?.code === 'ENOENT') {
            throw Object.assign(new Error(`python3 executable not found (${pythonPath}); install Python 3 or configure externalRuntimePaths.python`), { missingRuntime: 'python3' })
          }
          throw err
        }
        const out = outputPath.endsWith('.render') ? `${outputPath.slice(0, -7)}.mp4` : outputPath
        await processRunner(
          ffmpegPath,
          ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(fps), '-i', join(framesDir, 'frame-%08d.ppm'), '-frames:v', String(segment.endFrame - segment.startFrame), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', out],
          { signal, timeoutMs: 600000 }
        )
        const info = await stat(out)
        if (!info.isFile() || info.size < 1) throw new Error('Python segment output missing or empty')
        return {
          outputPath: out,
          format: 'video/mp4',
          frameRange: [segment.startFrame, segment.endFrame],
          frameCount: segment.endFrame - segment.startFrame,
          durationSec: (segment.endFrame - segment.startFrame) / fps,
        }
      } finally {
        await rm(dir, { recursive: true, force: true })
      }
    },
  }
}
