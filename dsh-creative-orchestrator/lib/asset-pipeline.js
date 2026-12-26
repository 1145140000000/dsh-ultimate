import { createAssetTokenRegistry } from './asset-token-gate.js'
/**
 * End-to-End Semantic Asset -> Cutout -> Shot Binding Pipeline (`asset-pipeline.js`).
 *
 * Supports full media taxonomy (`image`, `video`, `audio`, `transparent-cutout`, `3d-model`)
 * and binds assets to director shots via `matchDirectorShotsToAssets()` semantic scoring
 * rather than blind round-robin assignment.
 */

import { readFile } from 'node:fs/promises'
import { basename, extname, relative } from 'node:path'
import { fetchPublicAssetToMediaRoot } from './asset-fetcher.js'
import { collectMediaAssets } from './asset-collector.js'
import { matchDirectorShotsToAssets } from './director.js'
import { extractTransparentCutout } from './image-cutout.js'

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp'])
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov'])
const AUDIO_EXTS = new Set(['.mp3', '.wav'])
const MODEL_3D_EXTS = new Set(['.glb', '.gltf'])

const CUTOUT_TARGET_MODES = new Set(['macro-object', 'annotated-callout'])
const MEDIA_TARGET_MODES = new Set(['full-bleed-footage', 'macro-object', 'annotated-callout', 'split-screen', 'contrast-before-after'])

export function classifyMediaType(filePath) {
  const ext = extname(String(filePath || '')).toLowerCase()
  if (IMAGE_EXTS.has(ext)) return 'image'
  if (VIDEO_EXTS.has(ext)) return 'video'
  if (AUDIO_EXTS.has(ext)) return 'audio'
  if (MODEL_3D_EXTS.has(ext)) return '3d-model'
  return 'unknown'
}

function mimeForExt(filePath) {
  const ext = extname(String(filePath || '')).toLowerCase()
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg'
  if (ext === '.webp') return 'image/webp'
  if (ext === '.mp4') return 'video/mp4'
  if (ext === '.webm') return 'video/webm'
  if (ext === '.mov') return 'video/quicktime'
  return 'image/png'
}

function expandCjkBigrams(text) {
  const raw = String(text || '').toLowerCase()
  const tokens = raw.split(/[^a-z0-9\u4e00-\u9fff]+/u).filter(t => t.length >= 2)
  const out = new Set(tokens)
  for (const tok of tokens) {
    if (/^[\u4e00-\u9fff]{3,}$/u.test(tok)) {
      for (let i = 0; i < tok.length - 1; i++) out.add(tok.slice(i, i + 2))
    }
  }
  return [...out]
}

function tokenizeName(filePath) {
  return expandCjkBigrams(basename(String(filePath || ''), extname(String(filePath || ''))))
}

export async function prepareShotMediaBindings({
  plan,
  mediaRoots = [],
  assetUrls = [],
  localAssetPaths = [],
  assetMetadata = [],
  assetServerBaseUrl = null,
  cutoutMode = 'anime-grabcut',
  minMatchScore = 0.05,
  allowUnmatchedFallback = false,
  requireAssetToken = false, // local mediaRoots binder; MCP 3D generation boundary (bin/dsh-mcp-server.mjs) enforces true by default
  assetTokens = [],
  assetTokenRegistry = null,
  existingShotContent = {},
  fetchFn = fetchPublicAssetToMediaRoot,
  cutoutFn = extractTransparentCutout,
} = {}) {
  if (!plan || !Array.isArray(plan.shots)) {
    throw new TypeError('plan with shots array is required')
  }
  if (requireAssetToken) {
    const reg = assetTokenRegistry || createAssetTokenRegistry()
    const gate = await reg.verifyAll(assetTokens, { requireAtLeastOne: true, allowFallback: allowUnmatchedFallback })
    if (!gate.ok) {
      throw Object.assign(new Error(gate.message || gate.error), { code: gate.error, gate })
    }
  }
  const roots = Array.isArray(mediaRoots) ? mediaRoots.filter(Boolean) : []
  const shotContent = { ...existingShotContent }
  const catalog = []
  let fetchedCount = 0
  let cutoutCount = 0

  const addCandidate = (entry) => {
    const mediaType = entry.mediaType || classifyMediaType(entry.path)
    if (mediaType === 'unknown') return
    const id = entry.id || `asset-${catalog.length + 1}`
    const title = entry.title || basename(String(entry.path || id))
    const tags = Array.isArray(entry.tags) && entry.tags.length ? entry.tags : tokenizeName(entry.path || title)
    catalog.push({
      id,
      kind: mediaType === 'video' ? 'video' : 'image',
      mediaType,
      title,
      tags,
      description: entry.description || `${title} ${tags.join(' ')}`,
      path: entry.path || null,
      uri: entry.uri || null,
      imageDataUri: entry.imageDataUri || null,
      license: entry.license || 'workspace-supplied',
      source: entry.source || 'local',
    })
  }

  for (const item of Array.isArray(assetMetadata) ? assetMetadata : []) {
    if (item && (item.path || item.uri)) addCandidate(item)
  }

  for (const rawPath of Array.isArray(localAssetPaths) ? localAssetPaths : []) {
    if (typeof rawPath === 'string') addCandidate({ path: rawPath, source: 'local' })
  }

  for (const url of Array.isArray(assetUrls) ? assetUrls : []) {
    if (!roots.length) break
    const fetched = await fetchFn({ url, allowedRoots: roots, returnDataUri: true })
    if (fetched?.ok && fetched.filePath) {
      addCandidate({
        path: fetched.filePath,
        uri: url,
        imageDataUri: fetched.imageDataUri || null,
        source: 'fetched',
      })
      fetchedCount++
    }
  }

  if (!catalog.length && roots.length) {
    const collected = await collectMediaAssets({ mediaRoots: roots, plan })
    for (const item of collected.assets || []) {
      if (item?.path) addCandidate({ path: item.path, source: 'collected' })
    }
  }

  const semanticMatching = catalog.length ? matchDirectorShotsToAssets(plan, catalog) : { matches: [] }
  const catalogById = new Map(catalog.map(c => [c.id, c]))
  const boundShots = []
  const unmatchedShots = []
  const cutoutCache = new Map()
  let fallbackCursor = 0

  for (const shot of plan.shots) {
    const mode = shot?.visualGrammar?.mode || ''
    if (!MEDIA_TARGET_MODES.has(mode)) continue
    if (shotContent[shot.id]?.imageDataUri || shotContent[shot.id]?.mediaUri || shotContent[shot.id]?.mediaUrl) {
      boundShots.push({ shotId: shot.id, mode, source: 'caller-supplied', mediaType: shotContent[shot.id].mediaType || 'image', cutout: false })
      continue
    }
    if (!catalog.length) {
      unmatchedShots.push({ shotId: shot.id, mode, reason: 'empty-asset-catalog' })
      continue
    }

    const matchRow = semanticMatching.matches.find(m => m.shotId === shot.id)
    const topCandidate = matchRow?.candidates?.[0]
    let chosen = null
    let matchScore = 0
    if (topCandidate && topCandidate.score >= minMatchScore) {
      chosen = catalogById.get(topCandidate.assetId) || null
      matchScore = topCandidate.score
    } else {
      const shotTokens = new Set(expandCjkBigrams([shot.title, shot.purpose, shot.visualMetaphor].join(' ')))
      let best = null
      let bestScore = 0
      for (const item of catalog) {
        const itemTokens = new Set(expandCjkBigrams([item.title, item.description, ...(item.tags || [])].join(' ')))
        let hits = 0
        for (const tk of shotTokens) if (itemTokens.has(tk)) hits++
        const sc = shotTokens.size ? hits / shotTokens.size : 0
        if (sc > bestScore) { bestScore = sc; best = item }
      }
      if (best && bestScore >= minMatchScore) {
        chosen = best
        matchScore = Number(bestScore.toFixed(3))
      } else if (allowUnmatchedFallback) {
        chosen = catalog[fallbackCursor % catalog.length]
        fallbackCursor++
      }
    }

    if (!chosen) {
      unmatchedShots.push({ shotId: shot.id, mode, reason: 'below-semantic-match-threshold' })
      continue
    }

    if (chosen.mediaType === 'video') {
      let mediaUrl = chosen.uri || null
      if (!mediaUrl && assetServerBaseUrl && roots.length && chosen.path) {
        const rel = relative(roots[0], chosen.path).replace(/\\/g, '/')
        if (rel && !rel.startsWith('..')) {
          mediaUrl = `${String(assetServerBaseUrl).replace(/\/+$/, '')}/media/${rel}`
        }
      }
      const shotDur = Math.max(0.5, Number(shot.endSec || 4) - Number(shot.startSec || 0))
      shotContent[shot.id] = {
        ...(shotContent[shot.id] || {}),
        mediaType: 'video',
        mediaUri: mediaUrl || `file://${chosen.path}`,
        sourceIn: 0,
        sourceOut: shotDur,
        playbackRate: 1,
        fitMode: 'cover',
        audioPolicy: 'mute-or-mix',
      }
      boundShots.push({ shotId: shot.id, mode, mediaType: 'video', source: chosen.source, matchScore, cutout: false })
      continue
    }

    if (chosen.mediaType === 'image') {
      let dataUri = chosen.imageDataUri || null
      let usedCutout = false
      if (CUTOUT_TARGET_MODES.has(mode) && roots.length && chosen.path) {
        const cacheKey = `${chosen.path}::${cutoutMode}`
        if (cutoutCache.has(cacheKey)) {
          dataUri = cutoutCache.get(cacheKey)
          usedCutout = Boolean(dataUri)
        } else {
          try {
            const cut = await cutoutFn({
              imagePath: chosen.path,
              mode: cutoutMode,
              allowedRoots: roots,
              returnDataUri: true,
            })
            if (cut?.ok && cut.imageDataUri) {
              dataUri = cut.imageDataUri
              cutoutCache.set(cacheKey, dataUri)
              usedCutout = true
              cutoutCount++
            }
          } catch {
            // Fall back cleanly to raw image DataURI when Pillow/cutout is unavailable
          }
        }
      }
      if (!dataUri && chosen.path) {
        const buf = await readFile(chosen.path)
        dataUri = `data:${mimeForExt(chosen.path)};base64,${buf.toString('base64')}`
      }
      if (dataUri) {
        shotContent[shot.id] = {
          ...(shotContent[shot.id] || {}),
          mediaType: usedCutout ? 'transparent-cutout' : 'image',
          imageDataUri: dataUri,
          fitMode: 'cover',
        }
        boundShots.push({ shotId: shot.id, mode, mediaType: usedCutout ? 'transparent-cutout' : 'image', source: chosen.source, matchScore, cutout: usedCutout })
      }
    }
  }

  return {
    ok: true,
    shotContent,
    boundAssetCount: boundShots.length,
    fetchedCount,
    cutoutCount,
    boundShots,
    unmatchedShots,
  }
}
