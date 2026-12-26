import { createHash } from 'node:crypto'

export const RENDER_GRAPH_SCHEMA_VERSION = 1

export function toRationalTime(seconds, rate = 30) {
  const r = Number(rate)
  const s = Number(seconds)
  if (!Number.isFinite(r) || r <= 0) throw new RangeError('rate must be a positive finite number')
  if (!Number.isFinite(s) || s < 0) throw new RangeError('seconds must be a non-negative finite number')
  return { value: Math.round(s * r), rate: r }
}

export function rationalTimeToSeconds(rt) {
  if (!rt || !Number.isFinite(Number(rt.value)) || !Number.isFinite(Number(rt.rate)) || Number(rt.rate) <= 0) {
    throw new TypeError('invalid RationalTime')
  }
  return Number(rt.value) / Number(rt.rate)
}

export function rationalTimeToFrames(rt, targetRate) {
  const tr = Number(targetRate)
  if (!Number.isFinite(tr) || tr <= 0) throw new RangeError('targetRate must be a positive finite number')
  return Math.round(rationalTimeToSeconds(rt) * tr)
}

export function toTimeRange(startSec, durationSec, rate = 30) {
  return {
    startTime: toRationalTime(startSec, rate),
    duration: toRationalTime(durationSec, rate),
  }
}

function stableHash(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16)
}

/**
 * Builds a deterministic, acyclic Render Graph (OTIO RationalTime + MLT-style node DAG)
 * from a compiled EDL and explicit media/audio/subtitle bindings.
 */
export function buildVideoRenderGraph(edl, {
  assetPaths = {},
  lutPaths = {},
  audioProject = null,
  subtitlePath = null,
  width = 1920,
  height = 1080,
  crf = 18,
  preset = 'medium',
} = {}) {
  if (!edl || !edl.ok || !Array.isArray(edl.tracks)) {
    throw new TypeError('buildVideoRenderGraph requires a valid compiled EDL')
  }
  const fps = edl.fps
  const nodes = []
  const nodeIds = new Set()
  const addNode = (node) => {
    if (nodeIds.has(node.id)) throw new Error(`duplicate render graph node id: ${node.id}`)
    for (const dep of node.inputs || []) {
      if (!nodeIds.has(dep)) throw new Error(`render graph node ${node.id} references missing input ${dep}`)
    }
    const cacheKey = stableHash({ type: node.type, inputs: node.inputs, params: node.params, timeRange: node.timeRange })
    const full = { ...node, cacheKey }
    nodeIds.add(full.id)
    nodes.push(full)
    return full.id
  }

  const videoTracks = edl.tracks.filter(t => ['video', 'overlay'].includes(t.kind) && !t.muted)
  const solo = videoTracks.filter(t => t.solo)
  const activeTracks = solo.length ? solo : videoTracks
  const clipOutputs = []

  for (const track of activeTracks) {
    for (const clip of track.clips) {
      if (clip.disabled) continue
      const durSec = clip.durationFrames / fps
      const startSec = clip.startFrame / fps
      const tr = toTimeRange(startSec, durSec, fps)

      const srcId = addNode({
        id: `src-${clip.id}`,
        type: 'media-source',
        inputs: [],
        timeRange: toTimeRange(clip.sourceInSec, clip.sourceOutSec - clip.sourceInSec, fps),
        params: { assetId: clip.assetId, pathBound: Boolean(assetPaths?.[clip.assetId]) },
      })

      const trimId = addNode({
        id: `trim-${clip.id}`,
        type: 'video-trim',
        inputs: [srcId],
        timeRange: tr,
        params: { sourceInSec: clip.sourceInSec, sourceOutSec: clip.sourceOutSec },
      })

      let current = trimId
      const hasSpeed = Array.isArray(clip.speedCurve) && clip.speedCurve.some(p => p.rate !== 1)
      if (hasSpeed || clip.playbackRate !== 1) {
        current = addNode({
          id: `remap-${clip.id}`,
          type: 'time-remap',
          inputs: [current],
          timeRange: tr,
          params: { playbackRate: clip.playbackRate, speedCurve: clip.speedCurve },
        })
      }

      if (Array.isArray(clip.keyframes) && clip.keyframes.length) {
        current = addNode({
          id: `xfm-${clip.id}`,
          type: 'transform',
          inputs: [current],
          timeRange: tr,
          params: { keyframeCount: clip.keyframes.length },
        })
      }

      if (clip.colorGrade) {
        current = addNode({
          id: `grade-${clip.id}`,
          type: 'color-grade',
          inputs: [current],
          timeRange: tr,
          params: { hasLut: Boolean(clip.colorGrade.lut), lutBound: Boolean(lutPaths?.[clip.assetId]) },
        })
      }

      if (clip.transitionIn || clip.transitionOut) {
        current = addNode({
          id: `trans-${clip.id}`,
          type: 'transition',
          inputs: [current],
          timeRange: tr,
          params: { transitionIn: clip.transitionIn || null, transitionOut: clip.transitionOut || null },
        })
      }

      clipOutputs.push({ id: current, trackIndex: track.index, startFrame: clip.startFrame, clipId: clip.id })
    }
  }

  clipOutputs.sort((a, b) => a.trackIndex - b.trackIndex || a.startFrame - b.startFrame || a.clipId.localeCompare(b.clipId))

  const timelineRange = toTimeRange(0, edl.durationFrames / fps, fps)
  let videoOut = clipOutputs.length
    ? addNode({
        id: 'overlay-master',
        type: 'overlay',
        inputs: clipOutputs.map(c => c.id),
        timeRange: timelineRange,
        params: { width, height, fps, layerCount: clipOutputs.length },
      })
    : null

  if (videoOut && subtitlePath) {
    videoOut = addNode({
      id: 'subtitle-burnin',
      type: 'subtitle-burnin',
      inputs: [videoOut],
      timeRange: timelineRange,
      params: { subtitleBound: true },
    })
  }

  const encoderInputs = []
  if (videoOut) encoderInputs.push(videoOut)

  if (audioProject) {
    const audioId = addNode({
      id: 'audio-mix',
      type: 'audio-mix',
      inputs: [],
      timeRange: timelineRange,
      params: { trackCount: Array.isArray(audioProject.tracks) ? audioProject.tracks.length : 0, sampleRate: audioProject.sampleRate || 48000 },
    })
    encoderInputs.push(audioId)
  }

  const encoderId = addNode({
    id: 'output-encoder',
    type: 'output-encoder',
    inputs: encoderInputs,
    timeRange: timelineRange,
    params: { width, height, fps, crf, preset, codec: 'libx264' },
  })

  return {
    schemaVersion: RENDER_GRAPH_SCHEMA_VERSION,
    fps,
    durationFrames: edl.durationFrames,
    nodeCount: nodes.length,
    rootNodeId: encoderId,
    graphHash: stableHash(nodes.map(n => n.cacheKey)),
    nodes,
  }
}
