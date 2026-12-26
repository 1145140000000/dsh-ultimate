/**
 * Jianying / CapCut Transparent-Layer Draft Bridge (`jianying-bridge.js`).
 *
 * Generates a Jianying (`剪映`) draft directory payload (`draft_content.json` +
 * `draft_meta_info.json`) placing Remotion / Blender transparent RGBA overlay
 * layers on an independent PIP/overlay track above the main video track so
 * desktop creators on Windows/macOS can freely move, scale, and add FX inside
 * Jianying.
 */

import { randomUUID } from 'node:crypto'

export function buildJianyingDraftExport({
  draftName = 'DSH_3D_Transparent_Master',
  width = 1920,
  height = 1080,
  fps = 30,
  durationSec = 6,
  baseVideoPath = '',
  transparentOverlayPaths = [],
  subtitleText = '',
} = {}) {
  const durationUs = Math.max(100000, Math.round(Number(durationSec || 6) * 1_000_000))
  const draftId = randomUUID().toUpperCase()
  const materialsVideos = []
  const tracks = []

  if (baseVideoPath) {
    const matId = randomUUID().toUpperCase()
    materialsVideos.push({
      id: matId,
      type: 'video',
      path: baseVideoPath,
      material_name: baseVideoPath.split('/').pop() || 'base_master.mp4',
      width,
      height,
      duration: durationUs,
      has_alpha: false,
    })
    tracks.push({
      id: randomUUID().toUpperCase(),
      type: 'video',
      attribute: 0,
      segments: [{
        id: randomUUID().toUpperCase(),
        material_id: matId,
        target_timerange: { start: 0, duration: durationUs },
        source_timerange: { start: 0, duration: durationUs },
        clip: { scale: { x: 1, y: 1 }, transform: { x: 0, y: 0 }, alpha: 1.0 },
      }],
    })
  }

  const overlays = Array.isArray(transparentOverlayPaths)
    ? transparentOverlayPaths.filter(Boolean)
    : []
  for (const overlayPath of overlays) {
    const matId = randomUUID().toUpperCase()
    materialsVideos.push({
      id: matId,
      type: 'video',
      path: overlayPath,
      material_name: overlayPath.split('/').pop() || 'overlay_rgba.mov',
      width,
      height,
      duration: durationUs,
      has_alpha: true,
    })
    tracks.push({
      id: randomUUID().toUpperCase(),
      type: 'video',
      attribute: 1,
      segments: [{
        id: randomUUID().toUpperCase(),
        material_id: matId,
        target_timerange: { start: 0, duration: durationUs },
        source_timerange: { start: 0, duration: durationUs },
        clip: { scale: { x: 1, y: 1 }, transform: { x: 0, y: 0 }, alpha: 1.0 },
      }],
    })
  }

  const materialsTexts = []
  if (subtitleText) {
    const textMatId = randomUUID().toUpperCase()
    materialsTexts.push({
      id: textMatId,
      type: 'text',
      content: JSON.stringify({ text: String(subtitleText), styles: [{ fill: { content: { solid: { color: [1, 1, 1] } } } }] }),
    })
    tracks.push({
      id: randomUUID().toUpperCase(),
      type: 'text',
      attribute: 0,
      segments: [{
        id: randomUUID().toUpperCase(),
        material_id: textMatId,
        target_timerange: { start: 0, duration: durationUs },
      }],
    })
  }

  const draftContent = {
    id: draftId,
    name: draftName,
    fps: Number(fps) || 30,
    duration: durationUs,
    canvas_config: { width, height, ratio: `${width}:${height}` },
    materials: {
      videos: materialsVideos,
      texts: materialsTexts,
    },
    tracks,
    platform: { os: 'windows/macos', app_id: 'jianying-pro', schema: 'dsh-jianying-draft-v1' },
  }

  const draftMetaInfo = {
    draft_id: draftId,
    draft_name: draftName,
    tm_duration: durationUs,
    draft_fold_path: '',
    draft_removable_storage_device: '',
    tm_draft_create: Date.now() * 1000,
    tm_draft_modified: Date.now() * 1000,
  }

  return {
    ok: true,
    draftId,
    draftName,
    overlayCount: overlays.length,
    draftContent,
    draftMetaInfo,
  }
}

export const JIANYING_ALLOWED_EDIT_OPS = Object.freeze([
  'set-text',
  'audio-fade',
  'mix-mode',
  'trim-segment',
  'set-cover',
])

const ALLOWED_MIX_MODES = new Set(['normal', 'screen', 'multiply', 'overlay', 'add', 'darken', 'lighten'])

/**
 * Schema-gated edit dispatcher for Jianying/CapCut draft_content.json.
 * Pattern inspired by renezander030/capcut-cli: the AI emits structured commands
 * instead of mutating raw draft JSON directly.
 */
export function applyJianyingDraftEditCommands(draftContent, commands = []) {
  if (!draftContent || typeof draftContent !== 'object' || !Array.isArray(draftContent.tracks)) {
    return { ok: false, error: 'invalid draftContent object' }
  }
  const cloned = JSON.parse(JSON.stringify(draftContent))
  if (!cloned.materials || typeof cloned.materials !== 'object') cloned.materials = {}
  if (!Array.isArray(cloned.materials.texts)) cloned.materials.texts = []
  if (!Array.isArray(cloned.materials.audio_fades)) cloned.materials.audio_fades = []

  const results = []
  const errors = []

  const findSegment = (segmentId) => {
    for (const track of cloned.tracks) {
      if (!Array.isArray(track?.segments)) continue
      const seg = track.segments.find(s => s && s.id === segmentId)
      if (seg) return { track, segment: seg }
    }
    return null
  }

  for (const [idx, cmd] of (Array.isArray(commands) ? commands : []).entries()) {
    const op = String(cmd?.op || '').trim()
    if (!JIANYING_ALLOWED_EDIT_OPS.includes(op)) {
      errors.push(`cmd[${idx}]:unsupported-op:${op}`)
      continue
    }

    if (op === 'set-cover') {
      const coverPath = String(cmd?.path || '').trim()
      if (!coverPath) {
        errors.push(`cmd[${idx}]:missing-cover-path`)
        continue
      }
      cloned.cover = { path: coverPath, time_us: Math.max(0, Math.round(Number(cmd?.timeSec || 0) * 1_000_000)) }
      results.push({ index: idx, op, ok: true })
      continue
    }

    const found = findSegment(cmd?.segmentId)
    if (!found) {
      errors.push(`cmd[${idx}]:segment-not-found:${String(cmd?.segmentId || '')}`)
      continue
    }
    const { segment } = found

    if (op === 'set-text') {
      const newText = String(cmd?.text ?? '')
      const mat = cloned.materials.texts.find(m => m && m.id === segment.material_id)
      if (!mat) {
        errors.push(`cmd[${idx}]:text-material-not-found:${segment.material_id}`)
        continue
      }
      let parsed = {}
      try { parsed = JSON.parse(mat.content || '{}') } catch { parsed = {} }
      parsed.text = newText
      mat.content = JSON.stringify(parsed)
      results.push({ index: idx, op, segmentId: segment.id, ok: true })
    } else if (op === 'audio-fade') {
      const fadeInUs = Math.max(0, Math.round(Number(cmd?.fadeInSec || 0) * 1_000_000))
      const fadeOutUs = Math.max(0, Math.round(Number(cmd?.fadeOutSec || 0) * 1_000_000))
      const fadeId = randomUUID().toUpperCase()
      cloned.materials.audio_fades.push({ id: fadeId, fade_in_duration: fadeInUs, fade_out_duration: fadeOutUs })
      if (!Array.isArray(segment.extra_material_refs)) segment.extra_material_refs = []
      segment.extra_material_refs.push(fadeId)
      results.push({ index: idx, op, segmentId: segment.id, fadeId, ok: true })
    } else if (op === 'mix-mode') {
      const mode = String(cmd?.mode || '').trim().toLowerCase()
      if (!ALLOWED_MIX_MODES.has(mode)) {
        errors.push(`cmd[${idx}]:invalid-mix-mode:${mode}`)
        continue
      }
      segment.mix_mode = mode
      results.push({ index: idx, op, segmentId: segment.id, mode, ok: true })
    } else if (op === 'trim-segment') {
      const startUs = Math.max(0, Math.round(Number(cmd?.startSec || 0) * 1_000_000))
      const durationUs = Math.max(100_000, Math.round(Number(cmd?.durationSec || 1) * 1_000_000))
      segment.target_timerange = { start: startUs, duration: durationUs }
      if (segment.source_timerange) {
        segment.source_timerange = { start: Number(segment.source_timerange.start || 0), duration: durationUs }
      }
      results.push({ index: idx, op, segmentId: segment.id, ok: true })
    }
  }

  return {
    ok: errors.length === 0,
    appliedCount: results.length,
    results,
    errors,
    draftContent: cloned,
  }
}
