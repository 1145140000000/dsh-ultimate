
import { spawn } from 'node:child_process'

import {
  mkdir,
  readdir,
  stat,
  unlink,
  writeFile,
  rename,
} from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

import {
  basename,
  join,
  resolve,
} from 'node:path'

function runBinary(binary, args, options = {}) {
  const {
    timeoutMs = 30000,
    maxOutputBytes = 4 * 1024 * 1024,
  } = options

  return new Promise((resolvePromise, rejectPromise) => {
    let child

    try {
      child = spawn(binary, args, {
        shell: false,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch (error) {
      rejectPromise(error)
      return
    }

    const stdout = []
    const stderr = []

    let outputBytes = 0
    let settled = false

    const finish = (error, result) => {
      if (settled) return
      settled = true
      clearTimeout(timer)

      if (error) rejectPromise(error)
      else resolvePromise(result)
    }

    const collect = (target, chunk) => {
      outputBytes += chunk.length

      if (outputBytes > maxOutputBytes) {
        child.kill('SIGKILL')
        finish(new Error('binary output exceeds configured limit'))
        return
      }

      target.push(chunk)
    }

    child.stdout.on('data', chunk => collect(stdout, chunk))
    child.stderr.on('data', chunk => collect(stderr, chunk))

    child.on('error', error => {
      if (error.code === 'ENOENT') {
        finish(new Error(`binary not found: ${binary}`))
      } else {
        finish(error)
      }
    })

    child.on('close', code => {
      if (code !== 0) {
        finish(new Error(
          `${binary} exited with code ${code}: ` +
          Buffer.concat(stderr).toString('utf8').slice(-2000)
        ))
        return
      }

      finish(null, {
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8'),
      })
    })

    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      finish(new Error(`${binary} execution timed out`))
    }, timeoutMs)
  })
}

export async function executeDistillIngest({
  inputPath,
  outDir,
  ffmpegPath = 'ffmpeg',
  ffprobePath = 'ffprobe',
  frameInterval = 2,
}) {
  if (!inputPath || !outDir) {
    return {
      status: 'failed',
      error: 'inputPath and outDir are required',
    }
  }

  if (
    !Number.isFinite(frameInterval) ||
    frameInterval <= 0
  ) {
    return {
      status: 'failed',
      error: 'frameInterval must be a positive number',
    }
  }

  const source = resolve(inputPath)
  const destination = resolve(outDir)

  let sourceStat

  try {
    sourceStat = await stat(source)
  } catch (error) {
    if (error.code === 'ENOENT') {
      return {
        status: 'failed',
        error: 'input video does not exist',
        inputPath: source,
      }
    }

    throw error
  }

  if (!sourceStat.isFile() || sourceStat.size <= 0) {
    return {
      status: 'failed',
      error: 'input video is empty or is not a regular file',
    }
  }

  let probeResult

  try {
    probeResult = await runBinary(ffprobePath, [
      '-v', 'error',
      '-show_format',
      '-show_streams',
      '-of', 'json',
      source,
    ], {
      timeoutMs: 30000,
    })
  } catch (error) {
    return {
      status: 'failed',
      stage: 'ffprobe',
      error: String(error.message || error),
    }
  }

  let metadata

  try {
    metadata = JSON.parse(probeResult.stdout)
  } catch {
    return {
      status: 'failed',
      stage: 'ffprobe',
      error: 'ffprobe returned invalid JSON',
    }
  }

  const videoStream = metadata.streams?.find(
    stream => stream.codec_type === 'video'
  )

  if (!videoStream) {
    return {
      status: 'failed',
      stage: 'metadata',
      error: 'no video stream found',
    }
  }

  const duration = Number(metadata.format?.duration)

  if (!Number.isFinite(duration) || duration <= 0) {
    return {
      status: 'failed',
      stage: 'metadata',
      error: 'video duration is unavailable or invalid',
    }
  }

  const width = Number(videoStream.width)
  const height = Number(videoStream.height)

  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return {
      status: 'failed',
      stage: 'metadata',
      error: 'video dimensions are invalid',
    }
  }

  const framesDir = join(destination, 'frames')

  try {
    await mkdir(framesDir, {
      recursive: true,
    })
  } catch (error) {
    return {
      status: 'failed',
      stage: 'mkdir',
      error: String(error.message || error),
    }
  }

  // Remove only frames produced by this extractor; preserve all other files.
  try {
    const oldFrameNames = (await readdir(framesDir)).filter(
      name => /^frame-\d+\.jpg$/i.test(name)
    )
    for (const name of oldFrameNames) {
      await unlink(join(framesDir, name))
    }
  } catch (error) {
    return {
      status: 'failed',
      stage: 'frame-cleanup',
      error: `failed to remove stale frames: ${String(error.message || error)}`,
      outputDir: destination,
    }
  }

  const framePattern = join(
    framesDir,
    'frame-%06d.jpg'
  )

  try {
    await runBinary(ffmpegPath, [
      '-hide_banner',
      '-loglevel', 'error',
      '-i', source,
      '-map', '0:v:0',
      '-vf', `fps=1/${frameInterval}`,
      '-frames:v', '300',
      '-q:v', '3',
      '-y',
      framePattern,
    ], {
      timeoutMs: 120000,
      maxOutputBytes: 4 * 1024 * 1024,
    })
  } catch (error) {
    return {
      status: 'failed',
      stage: 'ffmpeg',
      error: String(error.message || error),
      outputDir: destination,
    }
  }

  let filenames

  try {
    filenames = (await readdir(framesDir))
      .filter(name => /^frame-\d+\.jpg$/i.test(name))
      .sort()
  } catch (error) {
    return {
      status: 'failed',
      stage: 'frame-list',
      error: String(error.message || error),
    }
  }

  if (filenames.length === 0) {
    return {
      status: 'failed',
      stage: 'frame-list',
      error: 'ffmpeg completed but no frames were generated',
      outputDir: destination,
    }
  }

  const frames = []
  const skippedFrames = []

  for (const filename of filenames) {
    const framePath = join(framesDir, filename)

    try {
      const frameStat = await stat(framePath)

      if (!frameStat.isFile() || frameStat.size <= 0) {
        skippedFrames.push({
          filename,
          error: 'not_a_nonempty_regular_file',
        })
        continue
      }

      frames.push({
        filename,
        path: framePath,
        size: frameStat.size,
      })
    } catch (error) {
      skippedFrames.push({
        filename,
        error: String(error?.code || error?.message || error),
      })
    }
  }

  if (frames.length === 0) {
    return {
      status: 'failed',
      stage: 'frame-list',
      error: `no usable frames extracted; ${skippedFrames.length} frame(s) failed validation`,
      outputDir: destination,
      skippedFrames,
    }
  }

  const manifest = {
    schemaVersion: 1,
    source: {
      filename: basename(source),
      size: sourceStat.size,
    },
    video: {
      duration,
      width,
      height,
      codec: videoStream.codec_name || null,
      frameRate: videoStream.avg_frame_rate || null,
    },
    extraction: {
      frameInterval,
      frameCount: frames.length,
      frames,
    },
  }

  manifest.skippedFrames = skippedFrames
  manifest.extraction.skippedCount = skippedFrames.length

  const manifestPath = join(destination, 'manifest.json')
  const manifestTempPath = join(
    destination,
    `.manifest-${process.pid}-${randomUUID()}.tmp`
  )

  try {
    await writeFile(
      manifestTempPath,
      JSON.stringify(manifest, null, 2) + '\n',
      {
        encoding: 'utf8',
        flag: 'wx',
        mode: 0o600,
      }
    )
    await rename(manifestTempPath, manifestPath)
  } catch (error) {
    try {
      await unlink(manifestTempPath)
    } catch (cleanupError) {
      if (cleanupError?.code !== 'ENOENT') {
        return {
          status: 'failed',
          stage: 'manifest',
          error: `manifest write failed and temp cleanup failed: ${String(cleanupError?.message || cleanupError)}`,
          outputDir: destination,
          frameCount: frames.length,
        }
      }
    }
    return {
      status: 'failed',
      stage: 'manifest',
      error: String(error.message || error),
      outputDir: destination,
      frameCount: frames.length,
    }
  }

  return {
    status: 'completed',
    persisted: true,
    outputDir: destination,
    frameCount: frames.length,
    frames,
    metadata: manifest.video,
    manifest,
  }
}
