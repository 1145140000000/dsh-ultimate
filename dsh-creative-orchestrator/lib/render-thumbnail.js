/**
 * Real first-frame thumbnail for finished render jobs (Round 79).
 * Round 78 thumbnails were recipe-identity SVG previews; once a class-A
 * EffectCraft job succeeds, extract frame 0 of the actual artifact with
 * ffmpeg (320px wide JPEG) and return it as a data URI the dashboard can
 * show directly. Failure is loud in the result (ok:false + error) and
 * never fails the render job itself.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

export function buildFirstFrameArgs({ inputPath, outputPath, width = 320 }) {
  return ['-y', '-i', inputPath, '-frames:v', '1', '-vf', `scale=${width}:-2`, '-q:v', '4', outputPath]
}

export function extractFirstFrameThumbnail({ artifactPath, width = 320, spawnFn = spawn, ffmpegPath = 'ffmpeg', timeoutMs = 30000 } = {}) {
  return new Promise((resolve) => {
    if (!artifactPath || !fs.existsSync(artifactPath)) {
      resolve({ ok: false, error: `artifact-missing: ${artifactPath || '(none)'}` })
      return
    }
    const outputPath = path.join(path.dirname(artifactPath), 'thumbnail.jpg')
    const child = spawnFn(ffmpegPath, buildFirstFrameArgs({ inputPath: artifactPath, outputPath, width }), { shell: false })
    let stderr = ''
    const timer = setTimeout(() => { try { child.kill('SIGKILL') } catch { /* gone */ } }, timeoutMs)
    timer.unref?.()
    child.stderr?.on('data', (d) => { stderr = (stderr + d).slice(-2048) })
    child.on('error', (e) => { clearTimeout(timer); resolve({ ok: false, error: `ffmpeg-startup-failed: ${e.message}` }) })
    child.on('close', (code) => {
      clearTimeout(timer)
      if (code !== 0 || !fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
        resolve({ ok: false, error: `ffmpeg-exit-${code}: ${stderr.trim().slice(-300)}` })
        return
      }
      const bytes = fs.readFileSync(outputPath)
      resolve({
        ok: true, kind: 'first-frame', width, thumbnailPath: outputPath,
        bytes: bytes.length, dataUri: `data:image/jpeg;base64,${bytes.toString('base64')}`,
      })
    })
  })
}
