/**
 * Authorized Media Asset Collector & Shot-Matching Curation (P2).
 * Safely scans allowlisted mediaRoots, extracts ffprobe metadata + SHA-256,
 * matches local assets to director shots, and reports explicit missing gaps.
 */

import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, readdir, realpath } from 'node:fs/promises'
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { runProcess } from './process-supervisor.js'

const DEFAULT_EXTENSIONS = new Set(['.mp4', '.mov', '.webm', '.wav', '.flac', '.mp3', '.png', '.jpg', '.jpeg', '.webp', '.svg'])

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

async function sha256File(file) {
  const h = createHash('sha256')
  for await (const chunk of createReadStream(file)) h.update(chunk)
  return h.digest('hex')
}

export async function collectMediaAssets({
  mediaRoots = [],
  plan = null,
  extensions = null,
  maxFiles = 200,
  maxDepth = 4,
  ffprobePath = 'ffprobe',
  probeMedia = true,
  processRunner = runProcess,
} = {}) {
  if (!Array.isArray(mediaRoots) || mediaRoots.length === 0) {
    return {
      ok: false,
      error: 'mediaRoots must contain at least one authorized directory',
      assets: [],
      matchedShots: [],
      missingRequirements: [],
    }
  }

  const extSet = extensions ? new Set(extensions.map(e => String(e).toLowerCase())) : DEFAULT_EXTENSIONS
  const assets = []
  const skipped = []

  const walk = async (dir, canonicalRoot, depth) => {
    if (depth > maxDepth || assets.length >= maxFiles) return
    let entries
    try { entries = await readdir(dir, { withFileTypes: true }) } catch { return }
    for (const entry of entries) {
      if (assets.length >= maxFiles) break
      const full = join(dir, entry.name)
      const lst = await lstat(full).catch(() => null)
      if (!lst || lst.isSymbolicLink()) {
        skipped.push({ path: full, reason: 'symlink-or-unreadable' })
        continue
      }
      if (lst.isDirectory()) {
        await walk(full, canonicalRoot, depth + 1)
        continue
      }
      if (!lst.isFile()) continue
      const ext = extname(entry.name).toLowerCase()
      if (!extSet.has(ext)) continue
      const canonicalFile = await realpath(full).catch(() => null)
      if (!canonicalFile || !inside(canonicalRoot, canonicalFile)) continue

      const kind = ['.wav', '.flac', '.mp3'].includes(ext)
        ? 'audio'
        : (['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(ext) ? 'image' : 'video')

      let probeMeta = null
      if (probeMedia && ext !== '.svg') {
        try {
          const res = await processRunner(
            ffprobePath,
            ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height,sample_rate,channels', '-of', 'json', canonicalFile],
            { timeoutMs: 8000, maxOutputBytes: 64 * 1024 }
          )
          const parsed = JSON.parse(res.stdout)
          const vStream = parsed.streams?.find(s => s.codec_type === 'video')
          const aStream = parsed.streams?.find(s => s.codec_type === 'audio')
          probeMeta = {
            durationSec: Number(parsed.format?.duration) || null,
            width: Number(vStream?.width) || null,
            height: Number(vStream?.height) || null,
            hasAudio: Boolean(aStream),
            sampleRate: Number(aStream?.sample_rate) || null,
          }
        } catch { /* non-fatal probe skip */ }
      }

      assets.push({
        id: `asset-${assets.length + 1}`,
        name: entry.name,
        path: canonicalFile,
        kind,
        ext,
        sizeBytes: lst.size,
        sha256: await sha256File(canonicalFile),
        media: probeMeta,
      })
    }
  }

  for (const rawRoot of mediaRoots) {
    const canonicalRoot = await realpath(resolve(String(rawRoot))).catch(() => null)
    if (!canonicalRoot) {
      skipped.push({ path: String(rawRoot), reason: 'root-unavailable' })
      continue
    }
    await walk(canonicalRoot, canonicalRoot, 0)
  }

  const shots = Array.isArray(plan?.shots) ? plan.shots : []
  const matchedShots = []
  const missingRequirements = []

  for (const shot of shots) {
    const keywords = `${shot.id || ''} ${shot.visualMode || ''} ${shot.label || ''} ${shot.description || ''}`.toLowerCase()
    let best = null
    let bestScore = 0
    for (const asset of assets) {
      if (asset.kind === 'audio') continue
      let score = asset.kind === 'video' ? 2 : 1
      const tokens = asset.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(Boolean)
      for (const tok of tokens) {
        if (tok.length >= 2 && keywords.includes(tok)) score += 3
      }
      if (score > bestScore) {
        bestScore = score
        best = asset
      }
    }
    if (best) {
      matchedShots.push({ shotId: shot.id, assetId: best.id, path: best.path, kind: best.kind, score: bestScore })
    } else {
      missingRequirements.push({
        shotId: shot.id,
        neededKind: 'video-or-image',
        reason: 'no matching visual asset found in authorized mediaRoots',
      })
    }
  }

  return {
    ok: true,
    scannedRoots: mediaRoots.length,
    assetCount: assets.length,
    assets,
    skipped,
    matchedShots,
    missingRequirements,
  }
}

export function buildPipLayoutPreset({
  preset = 'top-right',
  canvasWidth = 1920,
  canvasHeight = 1080,
  scale = 0.28,
  margin = 36,
  enterAtSec = 0,
  durationSec = 4,
} = {}) {
  const w = Math.max(320, Number(canvasWidth) || 1920)
  const h = Math.max(240, Number(canvasHeight) || 1080)
  const sc = Math.max(0.1, Math.min(0.8, Number(scale) || 0.28))
  const m = Math.max(0, Number(margin) || 36)
  const pipW = Math.round(w * sc)
  const pipH = Math.round(h * sc)
  const t0 = Math.max(0, Number(enterAtSec) || 0)
  const dur = Math.max(0.5, Number(durationSec) || 4)

  const positions = {
    'top-right': { x: w - pipW - m, y: m, offX: w + 40, offY: m },
    'top-left': { x: m, y: m, offX: -pipW - 40, offY: m },
    'bottom-right': { x: w - pipW - m, y: h - pipH - m, offX: w + 40, offY: h - pipH - m },
    'bottom-left': { x: m, y: h - pipH - m, offX: -pipW - 40, offY: h - pipH - m },
    'floating-card': { x: Math.round(w * 0.62), y: Math.round(h * 0.16), offX: Math.round(w * 0.62), offY: -pipH - 40 },
    'side-by-side': { x: Math.round(w * 0.52), y: Math.round((h - pipH) / 2), offX: w + 40, offY: Math.round((h - pipH) / 2) },
  }
  const pos = positions[preset]
  if (!pos) throw new Error(`unknown PiP preset: ${preset}`)

  const enterEnd = Math.min(dur * 0.35, 0.45)
  const exitStart = Math.max(enterEnd + 0.1, dur - 0.35)

  return {
    preset,
    canvas: { width: w, height: h },
    pipRect: { x: pos.x, y: pos.y, width: pipW, height: pipH, scale: sc },
    keyframes: [
      { property: 'positionX', timeSec: t0, value: pos.offX, interpolation: 'easeOut' },
      { property: 'positionX', timeSec: t0 + enterEnd, value: pos.x, interpolation: 'linear' },
      { property: 'positionY', timeSec: t0, value: pos.offY, interpolation: 'easeOut' },
      { property: 'positionY', timeSec: t0 + enterEnd, value: pos.y, interpolation: 'linear' },
      { property: 'scale', timeSec: t0, value: sc, interpolation: 'linear' },
      { property: 'opacity', timeSec: t0, value: 0, interpolation: 'linear' },
      { property: 'opacity', timeSec: t0 + enterEnd, value: 1, interpolation: 'linear' },
      { property: 'opacity', timeSec: t0 + exitStart, value: 1, interpolation: 'linear' },
      { property: 'opacity', timeSec: t0 + dur, value: 0, interpolation: 'linear' },
    ],
  }
}
