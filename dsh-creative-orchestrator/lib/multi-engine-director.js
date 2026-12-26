/**
 * Multi-Engine Director & Cross-Stack Mixer (`creative_multi_engine_mix`).
 *
 * Orchestrates heterogeneous animation engines (`python-anim`, `threejs-webgl`,
 * `sequence-composer`, `blender-cycles`, `motion-canvas`) across beat-aligned
 * segments, auto-degrades unavailable local binaries (e.g. Blender -> Three.js),
 * and compiles a ready-to-execute `creative_post_edit_plan` (`xfade` + `ae-whip` + `cyber-rgb`).
 */

import { buildBeatCutEditPlan } from './post-editor.js'
import { buildPythonAnimScript } from './python-anim-renderer.js'
import { buildBlenderPythonScript } from './blender-renderer.js'
import { buildSequenceTimelineHtml } from './sequence-composer.js'
import { composeHybrid3dPopoutHtml } from './hybrid-3d-compositor.js'

const SUPPORTED_ENGINES = ['sequence-composer', 'threejs-webgl', 'python-anim', 'blender-cycles']

export function buildMultiEngineMixPlan({
  topic = 'SIGNAL',
  durationSec = 12,
  bpm = 128,
  fps = 30,
  width = 1280,
  height = 720,
  engines = ['python-anim', 'threejs-webgl', 'sequence-composer', 'blender-cycles'],
  readyEngines = null,
  transition = 'circleopen',
  speedRamp = 'ae-whip',
  postFx = 'cyber-rgb',
  accentColor = '#ff2a85',
} = {}) {
  const dur = Math.max(2, Math.min(300, Number(durationSec) || 12))
  const safeBpm = Math.max(40, Math.min(240, Number(bpm) || 128))
  const requested = Array.isArray(engines) && engines.length ? engines : SUPPORTED_ENGINES

  // Auto-degrade engines whose local binary isn't available on the host
  const resolvedEngines = requested.map(eng => {
    if (readyEngines && eng === 'blender-cycles' && !readyEngines['blender-cycles']) {
      return { requested: eng, resolved: 'threejs-webgl', degraded: true, reason: 'blender not installed on host; routed to threejs-webgl' }
    }
    if (readyEngines && eng === 'python-anim' && !readyEngines['python-anim']) {
      return { requested: eng, resolved: 'sequence-composer', degraded: true, reason: 'python3 not installed on host; routed to sequence-composer' }
    }
    return { requested: eng, resolved: eng, degraded: false, reason: null }
  })

  const segDur = Number((dur / resolvedEngines.length).toFixed(3))
  const segments = resolvedEngines.map((item, idx) => {
    const startSec = Number((idx * segDur).toFixed(3))
    const endSec = Number(Math.min(dur, (idx + 1) * segDur).toFixed(3))
    const segTitle = `${topic} // 0${idx + 1}`
    let artifact = null
    if (item.resolved === 'python-anim') {
      artifact = { kind: 'python', ...buildPythonAnimScript({ title: segTitle, durationSec: segDur, fps, width, height, bpm: safeBpm, accentColor }) }
    } else if (item.resolved === 'blender-cycles') {
      artifact = { kind: 'blender', ...buildBlenderPythonScript({ title: segTitle, durationSec: segDur, fps, width, height, accentColor }) }
    } else if (item.resolved === 'threejs-webgl') {
      artifact = { kind: 'html', html: composeHybrid3dPopoutHtml({ title: segTitle, subtitle: `${safeBpm} BPM // 3D HERO`, width, height, fps, durationSec: segDur }) }
    } else {
      artifact = { kind: 'html', html: buildSequenceTimelineHtml({ topic: segTitle, durationSec: segDur, bpm: safeBpm, fps, width, height }) }
    }
    return {
      index: idx,
      requestedEngine: item.requested,
      resolvedEngine: item.resolved,
      degraded: item.degraded,
      degradeReason: item.reason,
      startSec,
      endSec,
      durationSec: Number((endSec - startSec).toFixed(3)),
      clipPlaceholder: `seg-${String(idx + 1).padStart(4, '0')}.mp4`,
      artifact,
    }
  })

  const postEditPlan = buildBeatCutEditPlan({
    clips: segments.map(s => ({ path: s.clipPlaceholder, startSec: 0, durationSec: s.durationSec, speedRamp })),
    bpm: safeBpm,
    transition,
    speedRamp,
    postFx,
    width,
    height,
    fps,
  })

  const degradations = segments
    .filter(s => s.degraded)
    .map(s => ({
      source: 'multi-engine',
      code: 'ENGINE_BINARY_UNAVAILABLE',
      segmentIndex: s.index,
      requestedEngine: s.requestedEngine,
      fallback: s.resolvedEngine,
      reason: s.degradeReason,
    }))
  return {
    ok: true,
    topic,
    durationSec: dur,
    bpm: safeBpm,
    fps,
    width,
    height,
    segmentCount: segments.length,
    degradations,
    segments,
    postEditPlan,
  }
}
