import { isFiniteNumber } from './core/spec-engine.js'
/**
 * Phase 55 — Pure JS Pixel-Level Frame Audit + Built-in PNG Decoder (`frame-pixel-audit.js`).
 *
 * Inspects decoded RGBA buffers OR real Chromium screenshot PNG buffers directly
 * (using only Node's built-in `node:zlib` — zero native deps) to detect:
 * - Near-total blackout frames (`FRAME_BLACKOUT`)
 * - Overexposed blown-out white frames (`FRAME_OVEREXPOSED`)
 * - Flat low-contrast / heavy-mask frames (`FRAME_LOW_CONTRAST`)
 * - Weak center subject separation (`FRAME_FLAT_OVERLAY`)
 */

import { inflateSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const PIXEL_AUDIT_ERRORS = Object.freeze({
  INVALID_BUFFER: 'FRAME_INVALID_BUFFER',
  UNSUPPORTED_PNG: 'FRAME_UNSUPPORTED_PNG',
  BLACKOUT: 'FRAME_BLACKOUT',
  OVEREXPOSED: 'FRAME_OVEREXPOSED',
  LOW_CONTRAST: 'FRAME_LOW_CONTRAST',
  FLAT_OVERLAY: 'FRAME_FLAT_OVERLAY',
  FROZEN_SEQUENCE: 'SEQUENCE_FROZEN',
  BLACK_SEQUENCE: 'SEQUENCE_BLACK_RUN',
  LOW_MOTION_RUN: 'LOW_MOTION_RUN',
})

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

function paethPredictor(a, b, c) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  if (pb <= pc) return b
  return c
}

/**
 * Decode standard non-interlaced 8-bit RGB (colorType 2) or RGBA (colorType 6)
 * PNG buffers (as produced by Chromium CDP `Page.captureScreenshot`) to RGBA.
 */
export function decodePngToRgba(pngBuffer) {
  const buf = Buffer.isBuffer(pngBuffer) ? pngBuffer : Buffer.from(pngBuffer || [])
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error('Invalid PNG signature')
  }

  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  let interlace = 0
  const idatChunks = []

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset)
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii')
    if (length > 0x7fffffff) throw new Error(`Invalid PNG chunk length: ${type}`)
    const dataStart = offset + 8
    const dataEnd = dataStart + length
    if (dataEnd + 4 > buf.length) throw new Error(`Truncated PNG chunk: ${type}`)
    const data = buf.subarray(dataStart, dataEnd)

    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
      interlace = data[12]
    } else if (type === 'IDAT') {
      idatChunks.push(data)
    } else if (type === 'IEND') {
      break
    }
    offset = dataEnd + 4 // skip CRC
  }

  if (!width || !height) throw new Error('Missing PNG IHDR dimensions')
  if (bitDepth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 6)) {
    const err = new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType}, interlace=${interlace})`)
    err.code = PIXEL_AUDIT_ERRORS.UNSUPPORTED_PNG
    throw err
  }

  const bpp = colorType === 6 ? 4 : 3
  const rowBytes = width * bpp
  const expected = height * (rowBytes + 1)
  if (expected <= 0 || expected > 256 * 1024 * 1024) {
    throw new Error(`PNG decoded size out of safe bounds: ${expected} bytes`)
  }
  const raw = inflateSync(Buffer.concat(idatChunks), { maxOutputLength: expected + 1024 })
  if (raw.length < expected) throw new Error('Inflated PNG data shorter than expected')

  const pixels = new Uint8Array(height * rowBytes)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (rowBytes + 1)]
    if (filter > 4) throw new Error(`Unsupported PNG scanline filter type: ${filter}`)
    const srcStart = y * (rowBytes + 1) + 1
    const dstStart = y * rowBytes
    for (let x = 0; x < rowBytes; x++) {
      const val = raw[srcStart + x]
      const a = x >= bpp ? pixels[dstStart + x - bpp] : 0
      const b = y > 0 ? pixels[dstStart - rowBytes + x] : 0
      const c = (x >= bpp && y > 0) ? pixels[dstStart - rowBytes + x - bpp] : 0
      let recon = val
      if (filter === 1) recon = (val + a) & 0xff
      else if (filter === 2) recon = (val + b) & 0xff
      else if (filter === 3) recon = (val + ((a + b) >> 1)) & 0xff
      else if (filter === 4) recon = (val + paethPredictor(a, b, c)) & 0xff
      pixels[dstStart + x] = recon
    }
  }

  if (bpp === 4) {
    return { width, height, rgba: pixels }
  }
  const rgba = new Uint8Array(width * height * 4)
  for (let i = 0, j = 0; i < pixels.length; i += 3, j += 4) {
    rgba[j] = pixels[i]
    rgba[j + 1] = pixels[i + 1]
    rgba[j + 2] = pixels[i + 2]
    rgba[j + 3] = 255
  }
  return { width, height, rgba }
}

function luminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function auditFrameRgba({
  width,
  height,
  rgba,
  stride = 1,
  strict = false,
  maxBlackRatio = strict ? 0.72 : 0.78,
  maxWhiteRatio = strict ? 0.85 : 0.90,
  minContrastStd = strict ? 10 : 8,
  minCenterEdgeDelta = strict ? 2.5 : 1.0,
  evidence = null,
} = {}) {
  const w = Number(width)
  const h = Number(height)
  const expectedLen = w * h * 4
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 || !rgba || rgba.length < expectedLen) {
    return {
      ok: false,
      assurance: 'pixel-level-rgba-audit',
      metrics: null,
      issues: [{ code: PIXEL_AUDIT_ERRORS.INVALID_BUFFER, message: 'RGBA frame buffer missing or smaller than width * height * 4.' }],
    }
  }

  const step = Math.max(1, Math.floor(Number(stride) || 1))
  let count = 0
  let blackCount = 0
  let whiteCount = 0
  let sumL = 0
  let sumL2 = 0
  let centerSum = 0
  let centerCount = 0
  let edgeSum = 0
  let edgeCount = 0

  const cx0 = w * 0.25
  const cx1 = w * 0.75
  const cy0 = h * 0.25
  const cy1 = h * 0.75

  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const i = (y * w + x) * 4
      const l = luminance(rgba[i], rgba[i + 1], rgba[i + 2])
      count += 1
      sumL += l
      sumL2 += l * l
      if (l < 12) blackCount += 1
      if (l > 245) whiteCount += 1
      if (x >= cx0 && x <= cx1 && y >= cy0 && y <= cy1) {
        centerSum += l
        centerCount += 1
      } else {
        edgeSum += l
        edgeCount += 1
      }
    }
  }

  const meanLuminance = count ? sumL / count : 0
  const variance = count ? Math.max(0, sumL2 / count - meanLuminance * meanLuminance) : 0
  const contrastStd = Math.sqrt(variance)
  const blackRatio = count ? blackCount / count : 0
  const whiteRatio = count ? whiteCount / count : 0
  const centerMean = centerCount ? centerSum / centerCount : meanLuminance
  const edgeMean = edgeCount ? edgeSum / edgeCount : meanLuminance
  const centerEdgeDelta = Math.abs(centerMean - edgeMean)

  const issues = []
  if (blackRatio > maxBlackRatio) {
    issues.push({
      code: PIXEL_AUDIT_ERRORS.BLACKOUT,
      message: `黑屏像素占比过高 (${(blackRatio * 100).toFixed(1)}%)，疑似遮罩盖死或渲染黑帧。`,
    })
  }
  if (whiteRatio > maxWhiteRatio) {
    issues.push({
      code: PIXEL_AUDIT_ERRORS.OVEREXPOSED,
      message: `过曝纯白像素占比过高 (${(whiteRatio * 100).toFixed(1)}%)，疑似闪白卡死或光照过爆。`,
    })
  }
  if (contrastStd < minContrastStd) {
    issues.push({
      code: PIXEL_AUDIT_ERRORS.LOW_CONTRAST,
      message: `画面对比度过低 (std=${contrastStd.toFixed(2)})，疑似纯色底或重滤镜糊死画面。`,
    })
  }
  if (minCenterEdgeDelta > 0 && centerEdgeDelta < minCenterEdgeDelta) {
    issues.push({
      code: PIXEL_AUDIT_ERRORS.FLAT_OVERLAY,
      message: `中心主体与边缘亮度差过小 (${centerEdgeDelta.toFixed(2)})，主体分离度不足。`,
    })
  }

  return {
    ok: issues.length === 0,
    status: issues.length === 0 ? 'pass' : 'fail',
    assurance: 'pixel-level-rgba-audit',
    thresholds: { maxBlackRatio, maxWhiteRatio, minContrastStd, minCenterEdgeDelta },
    ...(evidence && typeof evidence === 'object' ? { evidence } : {}),
    metrics: {
      sampledPixels: count,
      meanLuminance: Number(meanLuminance.toFixed(2)),
      contrastStd: Number(contrastStd.toFixed(2)),
      blackRatio: Number(blackRatio.toFixed(4)),
      whiteRatio: Number(whiteRatio.toFixed(4)),
      centerEdgeDelta: Number(centerEdgeDelta.toFixed(2)),
    },
    issues,
  }
}

export function auditPngBuffer(pngBuffer, options = {}) {
  try {
    const decoded = decodePngToRgba(pngBuffer)
    return auditFrameRgba({ ...options, ...decoded })
  } catch (err) {
    return {
      ok: false,
      assurance: 'pixel-level-rgba-audit',
      metrics: null,
      issues: [{
        code: err?.code || PIXEL_AUDIT_ERRORS.INVALID_BUFFER,
        message: err?.message || 'Failed to decode PNG frame for pixel audit.',
      }],
    }
  }
}

/**
 * Round 11 — Lightweight temporal frame-sequence audit.
 * Detects consecutive identical/near-static frames (`SEQUENCE_FROZEN`)
 * and consecutive near-black frames (`SEQUENCE_BLACK_RUN`).
 */
export function auditFrameSequenceBuffers(pngBuffers = [], {
  maxFrozenRun = 3,
  maxBlackRun = 2,
  maxMeanAbsDiff = 0.5,
  blackLumaThreshold = 12,
  blackRatioThreshold = 0.85,
  stride = 4,
} = {}) {
  const list = Array.isArray(pngBuffers) ? pngBuffers : []
  if (list.length < 2) {
    return { ok: true, status: 'unmeasured', reason: 'fewer than 2 frames supplied', sampledFrames: list.length, issues: [] }
  }
  const decoded = []
  for (let i = 0; i < list.length; i++) {
    try {
      decoded.push(decodePngToRgba(list[i]))
    } catch (err) {
      return {
        ok: false,
        status: 'fail',
        sampledFrames: i,
        issues: [{ code: PIXEL_AUDIT_ERRORS.INVALID_BUFFER, message: `Frame ${i} decode failed: ${err?.message || err}` }],
      }
    }
  }
  const step = Math.max(1, Math.floor(Number(stride) || 4))
  let frozenRun = 1
  let maxObservedFrozenRun = 1
  let blackRun = 0
  let maxObservedBlackRun = 0

  for (let i = 0; i < decoded.length; i++) {
    const f = decoded[i]
    let pxCount = 0
    let blackCount = 0
    for (let y = 0; y < f.height; y += step) {
      for (let x = 0; x < f.width; x += step) {
        const idx = (y * f.width + x) * 4
        if (luminance(f.rgba[idx], f.rgba[idx + 1], f.rgba[idx + 2]) < blackLumaThreshold) blackCount += 1
        pxCount += 1
      }
    }
    const isBlack = pxCount > 0 && (blackCount / pxCount) >= blackRatioThreshold
    blackRun = isBlack ? blackRun + 1 : 0
    if (blackRun > maxObservedBlackRun) maxObservedBlackRun = blackRun

    if (i > 0) {
      const prev = decoded[i - 1]
      if (prev.width === f.width && prev.height === f.height) {
        let diffSum = 0
        let diffCount = 0
        for (let y = 0; y < f.height; y += step) {
          for (let x = 0; x < f.width; x += step) {
            const idx = (y * f.width + x) * 4
            diffSum += (
              Math.abs(f.rgba[idx] - prev.rgba[idx]) +
              Math.abs(f.rgba[idx + 1] - prev.rgba[idx + 1]) +
              Math.abs(f.rgba[idx + 2] - prev.rgba[idx + 2])
            ) / 3
            diffCount += 1
          }
        }
        const meanDiff = diffCount ? diffSum / diffCount : 0
        frozenRun = meanDiff <= maxMeanAbsDiff ? frozenRun + 1 : 1
        if (frozenRun > maxObservedFrozenRun) maxObservedFrozenRun = frozenRun
      } else {
        frozenRun = 1
      }
    }
  }

  const issues = []
  if (maxObservedFrozenRun >= maxFrozenRun) {
    issues.push({
      code: PIXEL_AUDIT_ERRORS.FROZEN_SEQUENCE,
      message: `检测到连续 ${maxObservedFrozenRun} 帧几乎静止（阈值 ${maxFrozenRun} 帧，疑似画面卡死）。`,
    })
  }
  if (maxObservedBlackRun >= maxBlackRun) {
    issues.push({
      code: PIXEL_AUDIT_ERRORS.BLACK_SEQUENCE,
      message: `检测到连续 ${maxObservedBlackRun} 帧接近全黑（阈值 ${maxBlackRun} 帧，疑似黑场/空槽位）。`,
    })
  }
  return {
    ok: issues.length === 0,
    status: issues.length === 0 ? 'pass' : 'fail',
    sampledFrames: decoded.length,
    metrics: { maxObservedFrozenRun, maxObservedBlackRun },
    issues,
  }
}


/**
 * Round 13 — Fast full-duration FFmpeg `blackdetect` + `freezedetect` pass.
 * Scans the entire video timeline (never truncating at 11.5s) to catch short black
 * segments and multi-second frozen frames (e.g. a 9s frozen prism near the end).
 */
export function detectBlackAndFreezeIntervals(videoPath, {
  ffmpegPath = 'ffmpeg',
  durationSec = null,
  blackMinDurationSec = 0.2,
  blackPixelTh = 0.10,
  blackPicTh = 0.90,
  freezeNoise = '-50dB',
  freezeMinDurationSec = 1.5,
  timeoutMs = 60_000,
} = {}) {
  if (!videoPath || !existsSync(videoPath)) {
    return { ok: false, status: 'unmeasured', reason: `video file not found: ${videoPath}`, blackIntervals: [], freezeIntervals: [] }
  }
  const filterGraph = [
    `blackdetect=d=${Number(blackMinDurationSec)}:pix_th=${Number(blackPixelTh)}:pic_th=${Number(blackPicTh)}`,
    `freezedetect=n=${freezeNoise}:d=${Number(freezeMinDurationSec)}`,
  ].join(',')
  const proc = spawnSync(
    ffmpegPath,
    ['-hide_banner', '-nostats', '-i', videoPath, '-vf', filterGraph, '-an', '-f', 'null', '-'],
    { encoding: 'utf8', timeout: timeoutMs, stdio: ['ignore', 'ignore', 'pipe'], maxBuffer: 16 * 1024 * 1024 },
  )
  if (proc.error) {
    const msg = String(proc.error?.code || proc.error?.message || proc.error)
    return {
      ok: false,
      status: 'unmeasured',
      reason: /ETIMEDOUT/i.test(msg)
        ? `ffmpeg blackdetect/freezedetect timed out after ${timeoutMs}ms`
        : `ffmpeg blackdetect/freezedetect failed: ${msg.slice(0, 160)}`,
      blackIntervals: [],
      freezeIntervals: [],
    }
  }
  const stderr = String(proc.stderr || '')

  // Note: execFileSync with stdio ['ignore','ignore','pipe'] returns Buffer/string of stdout (empty) on exit 0;
  // capture stderr reliably using spawnSync when needed.
  return parseDetectStderr(stderr, durationSec)
}

function parseDetectStderr(stderr, durationSec) {
  const blackIntervals = []
  const blackRe = /black_start:([0-9.]+)\s+black_end:([0-9.]+)\s+black_duration:([0-9.]+)/g
  let m
  while ((m = blackRe.exec(stderr)) !== null) {
    blackIntervals.push({
      startSec: Number(Number(m[1]).toFixed(3)),
      endSec: Number(Number(m[2]).toFixed(3)),
      durationSec: Number(Number(m[3]).toFixed(3)),
    })
  }

  const freezeIntervals = []
  let pendingFreezeStart = null
  const freezeRe = /freeze_(start|end|duration):\s*([0-9.]+)/g
  while ((m = freezeRe.exec(stderr)) !== null) {
    const kind = m[1]
    const val = Number(m[2])
    if (kind === 'start') {
      pendingFreezeStart = val
    } else if (kind === 'end' && pendingFreezeStart !== null) {
      freezeIntervals.push({
        startSec: Number(pendingFreezeStart.toFixed(3)),
        endSec: Number(val.toFixed(3)),
        durationSec: Number(Math.max(0, val - pendingFreezeStart).toFixed(3)),
      })
      pendingFreezeStart = null
    } else if (kind === 'duration' && freezeIntervals.length > 0) {
      freezeIntervals[freezeIntervals.length - 1].durationSec = Number(val.toFixed(3))
    }
  }
  if (pendingFreezeStart !== null && Number.isFinite(durationSec) && durationSec > pendingFreezeStart) {
    freezeIntervals.push({
      startSec: Number(pendingFreezeStart.toFixed(3)),
      endSec: Number(durationSec.toFixed(3)),
      durationSec: Number((durationSec - pendingFreezeStart).toFixed(3)),
    })
  }

  return {
    ok: blackIntervals.length === 0 && freezeIntervals.length === 0,
    status: (blackIntervals.length === 0 && freezeIntervals.length === 0) ? 'pass' : 'fail',
    blackIntervals,
    freezeIntervals,
  }
}

/**
 * Round 13 — Full-duration MP4 frame-sampling + blackdetect/freezedetect audit.
 * Samples uniformly across `[0, duration - margin]` using fast input seeking (`-ss <t> -i <file> -frames:v 1`)
 * so long videos (e.g. 92s) achieve >= 90% coverage well within timeout.
 */
export function auditVideoFileFrames(videoPath, {
  intervalSec = 0.5,
  maxFrames = 24,
  ffmpegPath = 'ffmpeg',
  ffprobePath = 'ffprobe',
  strict = false,
  maxBlackRatio = strict ? 0.72 : 0.78,
  maxFrozenRun = 3,
  maxBlackRun = 2,
  maxMeanAbsDiff = 0.5,
  darkBorderLuma = 12,
  darkBorderRatioThreshold = 0.95,
  stride = 4,
  timeoutMs = 90_000,
  allowPartialWindow = false,
  blackMinDurationSec = 0.2,
  blackPixelTh = 0.10,
  blackPicTh = 0.90,
  freezeNoise = '-50dB',
  freezeMinDurationSec = 1.5,
  runFullScan = true,
  maxFailedFramesRatio = 0,
  maxConsecutiveFrameIssueRun = 2,
  nearStaticMeanAbsDiff = 2.0,
  minNearStaticRunFrames = 3,
} = {}) {
  if (!videoPath || !existsSync(videoPath)) {
    return {
      ok: false,
      status: 'unmeasured',
      reason: `video file not found: ${videoPath}`,
      source: videoPath || null,
      coverageStartSec: 0,
      coverageEndSec: 0,
      coverageRatio: 0,
      blackIntervals: [],
      freezeIntervals: [],
      nearStaticIntervals: [],
      frames: [],
      issues: [{ code: PIXEL_AUDIT_ERRORS.INVALID_BUFFER, message: `视频文件不存在或不可读: ${videoPath}` }],
    }
  }
  let durationSec = null
  try {
    const probeOut = execFileSync(
      ffprobePath,
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', videoPath],
      { encoding: 'utf8', timeout: 10_000, stdio: ['ignore', 'pipe', 'pipe'] },
    ).trim()
    const parsed = Number(probeOut)
    if (Number.isFinite(parsed) && parsed > 0) durationSec = Number(parsed.toFixed(3))
  } catch (err) {
    return {
      ok: false,
      status: 'unmeasured',
      reason: `ffprobe unavailable or failed: ${String(err?.message || err).slice(0, 160)}`,
      source: videoPath,
      coverageStartSec: 0,
      coverageEndSec: 0,
      coverageRatio: 0,
      blackIntervals: [],
      freezeIntervals: [],
      nearStaticIntervals: [],
      frames: [],
      issues: [],
    }
  }

  if (!durationSec || durationSec <= 0) {
    return {
      ok: false,
      status: 'unmeasured',
      reason: 'ffprobe returned invalid or zero duration',
      source: videoPath,
      durationSec,
      coverageStartSec: 0,
      coverageEndSec: 0,
      coverageRatio: 0,
      blackIntervals: [],
      freezeIntervals: [],
      nearStaticIntervals: [],
      frames: [],
      issues: [],
    }
  }

  const safeInterval = Math.max(0.1, Number(intervalSec) || 0.5)
  const cap = Math.max(2, Math.min(240, Math.floor(Number(maxFrames) || 24)))
  const targetCount = Math.min(cap, Math.max(2, Math.floor(durationSec / safeInterval)))
  const margin = Math.min(0.1, durationSec * 0.01)
  const endTarget = Math.max(0, durationSec - margin)
  const timestamps = []
  for (let i = 0; i < targetCount; i++) {
    const t = targetCount === 1 ? 0 : (endTarget * i) / (targetCount - 1)
    timestamps.push(Number(t.toFixed(3)))
  }

  const tmpDir = mkdtempSync(join(tmpdir(), 'dsh-r13-audit-'))
  const deadline = Date.now() + Math.max(5_000, Number(timeoutMs) || 90_000)
  try {
    const frames = []
    const pngBuffers = []
    let darkBorderFrames = 0
    let prevDecoded = null

    for (let i = 0; i < timestamps.length; i++) {
      const remaining = deadline - Date.now()
      if (remaining < 500) break
      const timeSec = timestamps[i]
      const outPng = join(tmpDir, `frame_${String(i).padStart(4, '0')}.png`)
      try {
        execFileSync(
          ffmpegPath,
          ['-v', 'error', '-ss', String(timeSec), '-i', videoPath, '-frames:v', '1', '-y', outPng],
          { timeout: Math.min(remaining, 15_000), stdio: ['ignore', 'pipe', 'pipe'] },
        )
      } catch {
        continue
      }
      if (!existsSync(outPng)) continue
      const buf = readFileSync(outPng)
      pngBuffers.push(buf)
      const sha256 = createHash('sha256').update(buf).digest('hex')
      let dec = null
      let audit = null
      try {
        dec = decodePngToRgba(buf)
        audit = auditFrameRgba({
          ...dec,
          strict,
          maxBlackRatio,
          stride,
          evidence: { source: videoPath, timeSec, sha256 },
        })
      } catch (err) {
        audit = {
          ok: false,
          metrics: null,
          issues: [{ code: err?.code || PIXEL_AUDIT_ERRORS.INVALID_BUFFER, message: err?.message || 'Failed to decode PNG frame for pixel audit.' }],
        }
      }

      let darkBorder = false
      let meanAbsDiffPrev = null
      if (dec) {
        let borderCount = 0
        let borderBlack = 0
        const safeStride = Math.max(1, stride)
        for (let x = 0; x < dec.width; x += safeStride) {
          for (const y of [0, dec.height - 1]) {
            const idx = (y * dec.width + x) * 4
            if (luminance(dec.rgba[idx], dec.rgba[idx + 1], dec.rgba[idx + 2]) < darkBorderLuma) borderBlack += 1
            borderCount += 1
          }
        }
        darkBorder = borderCount > 0 && (borderBlack / borderCount) >= darkBorderRatioThreshold
        if (darkBorder) darkBorderFrames += 1

        if (prevDecoded && prevDecoded.width === dec.width && prevDecoded.height === dec.height) {
          let diffSum = 0
          let diffCount = 0
          for (let y = 0; y < dec.height; y += safeStride) {
            for (let x = 0; x < dec.width; x += safeStride) {
              const idx = (y * dec.width + x) * 4
              diffSum += (
                Math.abs(dec.rgba[idx] - prevDecoded.rgba[idx]) +
                Math.abs(dec.rgba[idx + 1] - prevDecoded.rgba[idx + 1]) +
                Math.abs(dec.rgba[idx + 2] - prevDecoded.rgba[idx + 2])
              ) / 3
              diffCount += 1
            }
          }
          meanAbsDiffPrev = diffCount ? Number((diffSum / diffCount).toFixed(3)) : null
        }
        prevDecoded = dec
      }

      frames.push({
        index: i,
        timeSec,
        sha256,
        ok: audit.ok,
        meanLuminance: audit.metrics?.meanLuminance ?? null,
        contrastStd: audit.metrics?.contrastStd ?? null,
        blackRatio: audit.metrics?.blackRatio ?? null,
        whiteRatio: audit.metrics?.whiteRatio ?? null,
        centerEdgeDelta: audit.metrics?.centerEdgeDelta ?? null,
        meanAbsDiffPrev,
        darkBorder,
        issues: audit.issues,
      })
    }

    const coverageStartSec = frames.length ? frames[0].timeSec : 0
    const coverageEndSec = frames.length ? frames[frames.length - 1].timeSec : 0
    const coverageRatio = durationSec > 0
      ? Number(Math.min(1, (coverageEndSec - coverageStartSec + margin) / durationSec).toFixed(4))
      : 0

    let blackIntervals = []
    let freezeIntervals = []
    let scanStatus = 'skipped'
    if (runFullScan) {
      const rem = Math.max(2_000, deadline - Date.now())
      const detect = detectBlackAndFreezeIntervals(videoPath, {
        ffmpegPath,
        durationSec,
        blackMinDurationSec,
        blackPixelTh,
        blackPicTh,
        freezeNoise,
        freezeMinDurationSec,
        timeoutMs: rem,
      })
      scanStatus = detect.status
      blackIntervals = detect.blackIntervals || []
      freezeIntervals = detect.freezeIntervals || []
    }

    const seq = auditFrameSequenceBuffers(pngBuffers, {
      maxFrozenRun,
      maxBlackRun,
      maxMeanAbsDiff,
      blackRatioThreshold: maxBlackRatio,
      stride,
    })

    // Round 16 — Detect near-static / low-motion runs from adjacent sampled frame diffs
    const nearStaticIntervals = []
    const adjacentDiffs = []
    const safeMinRun = Math.max(2, Math.floor(Number(minNearStaticRunFrames) || 3))
    const safeDiffTh = Math.max(0, Number(nearStaticMeanAbsDiff ?? 2.0))
    let runStartIdx = null
    let runDiffs = []
    let maxNearStaticRunFrames = 1
    const flushNearStatic = (endIdx) => {
      if (runStartIdx === null) return
      const frameCount = endIdx - runStartIdx + 1
      if (frameCount > maxNearStaticRunFrames) maxNearStaticRunFrames = frameCount
      if (frameCount >= safeMinRun) {
        const startSec = frames[runStartIdx].timeSec
        const endSec = frames[endIdx].timeSec
        const sumD = runDiffs.reduce((a, b) => a + b, 0)
        nearStaticIntervals.push({
          startSec,
          endSec,
          durationSec: Number(Math.max(0, endSec - startSec).toFixed(3)),
          frameCount,
          meanAbsDiff: Number((runDiffs.length ? sumD / runDiffs.length : 0).toFixed(3)),
          maxMeanAbsDiff: Number((runDiffs.length ? Math.max(...runDiffs) : 0).toFixed(3)),
        })
      }
      runStartIdx = null
      runDiffs = []
    }
    for (let i = 1; i < frames.length; i++) {
      const d = frames[i].meanAbsDiffPrev
      if (typeof d === 'number' && Number.isFinite(d)) {
        adjacentDiffs.push(d)
        if (d <= safeDiffTh) {
          if (runStartIdx === null) runStartIdx = i - 1
          runDiffs.push(d)
        } else {
          flushNearStatic(i - 1)
        }
      } else {
        flushNearStatic(i - 1)
      }
    }
    if (runStartIdx !== null) flushNearStatic(frames.length - 1)
    const meanAdjacentDiff = adjacentDiffs.length
      ? Number((adjacentDiffs.reduce((a, b) => a + b, 0) / adjacentDiffs.length).toFixed(3))
      : null

    const issues = [...(seq.issues || [])]
    const truncated = frames.length < timestamps.length
    const sampleCoverage = {
      startSec: coverageStartSec,
      endSec: coverageEndSec,
      count: frames.length,
      ratio: coverageRatio,
    }
    const framesFailed = frames.filter(f => !f.ok).length
    const framePassRate = frames.length > 0
      ? Number(((frames.length - framesFailed) / frames.length).toFixed(4))
      : 0
    const frameIssuesByCode = {}
    let curIssueRun = 0
    let maxObservedFrameIssueRun = 0
    for (const f of frames) {
      if (!f.ok || (Array.isArray(f.issues) && f.issues.length > 0)) {
        curIssueRun += 1
        if (curIssueRun > maxObservedFrameIssueRun) maxObservedFrameIssueRun = curIssueRun
        for (const iss of (f.issues || [])) {
          const code = iss?.code || 'FRAME_ISSUE'
          frameIssuesByCode[code] = (frameIssuesByCode[code] || 0) + 1
        }
      } else {
        curIssueRun = 0
      }
    }
    const failedFramesRatio = frames.length > 0 ? framesFailed / frames.length : 0

    if (!allowPartialWindow && coverageRatio < 0.9) {
      issues.push({
        code: 'COVERAGE_INCOMPLETE',
        message: `视频采样覆盖率仅 ${(coverageRatio * 100).toFixed(1)}%（要求 >= 90%，覆盖区间 ${coverageStartSec}s–${coverageEndSec}s / 总长 ${durationSec}s）。`,
      })
    }
    if (framesFailed > 0 && failedFramesRatio > maxFailedFramesRatio) {
      const summary = Object.entries(frameIssuesByCode).map(([k, v]) => `${k}×${v}`).join(', ')
      issues.push({
        code: 'FRAME_AUDIT_AGGREGATE_FAILURE',
        message: `采样 ${frames.length} 帧中有 ${framesFailed} 帧未通过像素审计（通过率 ${(framePassRate * 100).toFixed(1)}%：${summary}）。`,
      })
    }
    if (maxObservedFrameIssueRun >= maxConsecutiveFrameIssueRun && maxConsecutiveFrameIssueRun > 0) {
      issues.push({
        code: 'FRAME_ISSUE_CONSECUTIVE_RUN',
        message: `检测到连续 ${maxObservedFrameIssueRun} 帧出现像素告警（阈值 ${maxConsecutiveFrameIssueRun} 帧）。`,
      })
    }
    const blackoutFrames = frames.filter(f => f.blackRatio !== null && f.blackRatio > maxBlackRatio).length
    if (blackoutFrames > 0) {
      issues.push({
        code: PIXEL_AUDIT_ERRORS.BLACKOUT,
        message: `采样 ${frames.length} 帧中有 ${blackoutFrames} 帧黑像素占比超过 ${(maxBlackRatio * 100).toFixed(0)}%`,
      })
    }
    if (blackIntervals.length > 0 && !issues.some(x => x.code === PIXEL_AUDIT_ERRORS.BLACK_SEQUENCE)) {
      issues.push({
        code: PIXEL_AUDIT_ERRORS.BLACK_SEQUENCE,
        message: `全时长 blackdetect 检出 ${blackIntervals.length} 段黑场区间（首段 ${blackIntervals[0].startSec}s–${blackIntervals[0].endSec}s）。`,
      })
    }
    if (freezeIntervals.length > 0 && !issues.some(x => x.code === PIXEL_AUDIT_ERRORS.FROZEN_SEQUENCE)) {
      issues.push({
        code: PIXEL_AUDIT_ERRORS.FROZEN_SEQUENCE,
        message: `全时长 freezedetect 检出 ${freezeIntervals.length} 段静止冻结区间（首段 ${freezeIntervals[0].startSec}s–${freezeIntervals[0].endSec}s）。`,
      })
    }
    if (nearStaticIntervals.length > 0) {
      issues.push({
        code: PIXEL_AUDIT_ERRORS.LOW_MOTION_RUN,
        message: `采样帧检出 ${nearStaticIntervals.length} 段低动态/近静止区间（首段 ${nearStaticIntervals[0].startSec}s–${nearStaticIntervals[0].endSec}s，平均帧差 ${nearStaticIntervals[0].meanAbsDiff}）。`,
      })
    }

    return {
      ok: issues.length === 0,
      status: issues.length === 0 ? 'pass' : 'fail',
      source: videoPath,
      durationSec,
      sampledFrames: frames.length,
      intervalSec: safeInterval,
      truncated,
      sampleCoverage,
      coverageStartSec,
      coverageEndSec,
      coverageRatio,
      framesFailed,
      framePassRate,
      frameIssuesByCode,
      fullScanStatus: scanStatus,
      blackIntervals,
      freezeIntervals,
      nearStaticIntervals,
      metrics: {
        blackoutFrames,
        darkBorderFrames,
        framesFailed,
        framePassRate,
        maxObservedFrameIssueRun,
        maxObservedFrozenRun: seq.metrics?.maxObservedFrozenRun ?? 0,
        maxObservedBlackRun: seq.metrics?.maxObservedBlackRun ?? 0,
        blackIntervalCount: blackIntervals.length,
        freezeIntervalCount: freezeIntervals.length,
        nearStaticIntervalCount: nearStaticIntervals.length,
        maxNearStaticRunFrames,
        meanAdjacentDiff,
      },
      frames,
      issues,
    }
  } finally {
    try { rmSync(tmpDir, { recursive: true, force: true }) } catch {}
  }
}

/**
 * Round 22 — Real pixel-level PNG cutout Alpha & edge-quality audit.
 * Reuses the built-in zero-dep `decodePngToRgba()` decoder.
 * Detects fake opaque cutouts, empty transparent PNGs, tiny subjects,
 * edge-clipped/rectangular boxes, and white/black fringe halos.
 */
export function auditCutoutPngAlpha(pngBufferOrPath, {
  minTransparentRatio = 0.02,
  minSubjectRatio = 0.03,
  maxEdgeTouchRatio = 0.9,
  maxFringeHaloRatio = 0.45,
} = {}) {
  let buf = pngBufferOrPath
  let sourcePath = null
  if (typeof pngBufferOrPath === 'string') {
    sourcePath = pngBufferOrPath
    if (!existsSync(pngBufferOrPath)) {
      return { ok: false, measured: false, sourcePath, issues: [{ code: 'CUTOUT_FILE_MISSING', severity: 'high', message: `Cutout PNG not found: ${pngBufferOrPath}` }] }
    }
    buf = readFileSync(pngBufferOrPath)
  }
  let decoded
  try {
    decoded = decodePngToRgba(buf)
  } catch (err) {
    return {
      ok: false,
      measured: false,
      sourcePath,
      issues: [{ code: err?.code || PIXEL_AUDIT_ERRORS.INVALID_BUFFER, severity: 'high', message: `Cutout PNG decode failed: ${err?.message || err}` }],
    }
  }
  const { width, height, rgba } = decoded
  const total = width * height
  if (!total || !rgba || rgba.length < total * 4) {
    return { ok: false, measured: false, sourcePath, issues: [{ code: PIXEL_AUDIT_ERRORS.INVALID_BUFFER, severity: 'high', message: 'Invalid decoded RGBA buffer' }] }
  }

  let transparentCount = 0
  let opaqueCount = 0
  let subjectCount = 0
  let semiCount = 0
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1

  let topTouch = 0
  let bottomTouch = 0
  let leftTouch = 0
  let rightTouch = 0

  let borderSamples = 0
  let fringeWhite = 0
  let fringeBlack = 0

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const r = rgba[i]
      const g = rgba[i + 1]
      const b = rgba[i + 2]
      const a = rgba[i + 3]
      if (a <= 16) transparentCount++
      else if (a >= 240) opaqueCount++
      else semiCount++

      if (a > 24) {
        subjectCount++
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
        if (y === 0) topTouch++
        if (y === height - 1) bottomTouch++
        if (x === 0) leftTouch++
        if (x === width - 1) rightTouch++
      }

      // Inspect semi-transparent boundary pixels OR opaque pixels adjacent to transparency
      let isBorder = a > 16 && a < 240
      if (!isBorder && a >= 240) {
        const upA = y > 0 ? rgba[((y - 1) * width + x) * 4 + 3] : 0
        const dnA = y < height - 1 ? rgba[((y + 1) * width + x) * 4 + 3] : 0
        const lfA = x > 0 ? rgba[(y * width + (x - 1)) * 4 + 3] : 0
        const rtA = x < width - 1 ? rgba[(y * width + (x + 1)) * 4 + 3] : 0
        if (upA <= 16 || dnA <= 16 || lfA <= 16 || rtA <= 16) isBorder = true
      }
      if (isBorder) {
        borderSamples++
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
        if (lum >= 242) fringeWhite++
        else if (lum <= 12) fringeBlack++
      }
    }
  }

  const transparentRatio = transparentCount / total
  const opaqueRatio = opaqueCount / total
  const subjectRatio = subjectCount / total
  const semiTransparentRatio = semiCount / total
  const edgeCoverage = {
    top: topTouch / width,
    bottom: bottomTouch / width,
    left: leftTouch / height,
    right: rightTouch / height,
  }
  const edgeTouchSides = Object.values(edgeCoverage).filter((v) => v > maxEdgeTouchRatio).length
  const fringeHaloRatio = borderSamples > 0 ? (fringeWhite + fringeBlack) / borderSamples : 0

  const issues = []
  if (subjectCount === 0) {
    issues.push({ code: 'CUTOUT_EMPTY_ALPHA', severity: 'high', message: 'Cutout PNG is completely transparent (zero subject pixels).' })
  } else {
    if (transparentRatio < minTransparentRatio) {
      issues.push({ code: 'CUTOUT_FULLY_OPAQUE', severity: 'high', message: `Cutout PNG has almost no transparency (transparentRatio=${transparentRatio.toFixed(4)} < ${minTransparentRatio}).` })
    }
    if (subjectRatio < minSubjectRatio) {
      issues.push({ code: 'CUTOUT_SUBJECT_TOO_SMALL', severity: 'high', message: `Cutout subject occupies only ${(subjectRatio * 100).toFixed(2)}% of frame (< ${(minSubjectRatio * 100).toFixed(2)}%).` })
    }
    if (edgeTouchSides >= 3) {
      issues.push({ code: 'CUTOUT_EDGE_CLIPPED', severity: 'high', message: `Cutout subject tightly touches ${edgeTouchSides}/4 edges (ratio > ${maxEdgeTouchRatio}); likely un-cutout rectangle or heavily clipped.` })
    }
    if (borderSamples >= 16 && fringeHaloRatio > maxFringeHaloRatio) {
      issues.push({ code: 'CUTOUT_FRINGE_HALO', severity: 'medium', message: `Elevated extreme white/black border halo ratio (${(fringeHaloRatio * 100).toFixed(1)}% of ${borderSamples} edge pixels).` })
    }
  }

  return {
    ok: !issues.some((i) => i.severity === 'high'),
    measured: true,
    sourcePath,
    width,
    height,
    transparentRatio: Number(transparentRatio.toFixed(4)),
    opaqueRatio: Number(opaqueRatio.toFixed(4)),
    semiTransparentRatio: Number(semiTransparentRatio.toFixed(4)),
    subjectRatio: Number(subjectRatio.toFixed(4)),
    bbox: maxX >= 0 ? { minX, minY, maxX, maxY } : null,
    edgeCoverage: {
      top: Number(edgeCoverage.top.toFixed(4)),
      bottom: Number(edgeCoverage.bottom.toFixed(4)),
      left: Number(edgeCoverage.left.toFixed(4)),
      right: Number(edgeCoverage.right.toFixed(4)),
    },
    edgeTouchSides,
    borderSamples,
    fringeHaloRatio: Number(fringeHaloRatio.toFixed(4)),
    fringeWhiteRatio: borderSamples > 0 ? Number((fringeWhite / borderSamples).toFixed(4)) : 0,
    fringeBlackRatio: borderSamples > 0 ? Number((fringeBlack / borderSamples).toFixed(4)) : 0,
    issues,
  }
}
