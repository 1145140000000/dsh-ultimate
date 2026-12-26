/**
 * Procedural SFX & Foley Cue Director (`sfx-foley-director.js`).
 *
 * Clean, zero-dependency design fusing ideas from:
 * - eakbulut/foley: cues as pure data (tone/noise/cluster layers, max 8 layers, clamped params,
 *   60ms per-cue cooldown to prevent rapid-fire rattle, screen-space stereo pan).
 * - owoevan-dev/sfx-skill: honest measurement principle (agent cannot hear; never claim it listened).
 * - lonecatone23/ComfyUI_LC_AV_nodes: beat/onset events expressed in both seconds and exact video frames.
 */

const ALLOWED_LAYER_TYPES = new Set(['tone', 'noise', 'cluster'])
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(Number(v)) ? Number(v) : lo))

export const MAX_SFX_LAYERS = 8

export const SFX_CUE_RECIPES = Object.freeze({
  'whoosh-fast': Object.freeze({ id: 'whoosh-fast', label: '快速掠过转场', durationSec: 0.35, defaultPan: 0, layers: Object.freeze([{ type: 'noise', freqHz: 900, gain: 0.45, attackMs: 25, decayMs: 260 }]) }),
  'impact-hit': Object.freeze({ id: 'impact-hit', label: '重击卡点音效', durationSec: 0.45, defaultPan: 0, layers: Object.freeze([{ type: 'tone', freqHz: 68, gain: 0.85, attackMs: 4, decayMs: 320 }, { type: 'noise', freqHz: 1800, gain: 0.35, attackMs: 2, decayMs: 90 }]) }),
  'ui-pop': Object.freeze({ id: 'ui-pop', label: '弹窗/标题气泡弹出', durationSec: 0.14, defaultPan: 0, layers: Object.freeze([{ type: 'tone', freqHz: 520, gain: 0.5, attackMs: 5, decayMs: 95 }]) }),
  'riser-tension': Object.freeze({ id: 'riser-tension', label: '情绪推高铺垫', durationSec: 1.4, defaultPan: 0, layers: Object.freeze([{ type: 'noise', freqHz: 420, gain: 0.55, attackMs: 900, decayMs: 250 }, { type: 'cluster', freqHz: 260, gain: 0.35, attackMs: 800, decayMs: 300 }]) }),
  'shutter-click': Object.freeze({ id: 'shutter-click', label: '快门定格切点', durationSec: 0.08, defaultPan: 0, layers: Object.freeze([{ type: 'noise', freqHz: 3200, gain: 0.5, attackMs: 1, decayMs: 45 }]) }),
  'sub-drop': Object.freeze({ id: 'sub-drop', label: '低频下潜落点', durationSec: 1.2, defaultPan: 0, layers: Object.freeze([{ type: 'tone', freqHz: 55, gain: 0.9, attackMs: 10, decayMs: 950 }]) }),
  'glitch-burst': Object.freeze({ id: 'glitch-burst', label: '故障闪烁短音', durationSec: 0.18, defaultPan: 0, layers: Object.freeze([{ type: 'cluster', freqHz: 1400, gain: 0.4, attackMs: 2, decayMs: 120 }, { type: 'noise', freqHz: 4200, gain: 0.35, attackMs: 1, decayMs: 80 }]) }),
  'chime-reveal': Object.freeze({ id: 'chime-reveal', label: '清脆揭晓提示音', durationSec: 0.75, defaultPan: 0, layers: Object.freeze([{ type: 'tone', freqHz: 880, gain: 0.45, attackMs: 8, decayMs: 620 }, { type: 'tone', freqHz: 1320, gain: 0.25, attackMs: 12, decayMs: 520 }]) }),
})

/**
 * Validates and clamps an untrusted SFX cue spec (max 8 layers).
 */
export function normalizeSfxCueSpec(spec = {}) {
  const rawLayers = Array.isArray(spec?.layers) ? spec.layers.slice(0, MAX_SFX_LAYERS) : []
  const layers = rawLayers
    .filter(l => l && ALLOWED_LAYER_TYPES.has(String(l.type || '').toLowerCase()))
    .map(l => ({
      type: String(l.type).toLowerCase(),
      freqHz: Math.round(clamp(l.freqHz ?? 440, 20, 18000)),
      gain: Number(clamp(l.gain ?? 0.5, 0, 1).toFixed(3)),
      attackMs: Math.round(clamp(l.attackMs ?? 5, 0, 5000)),
      decayMs: Math.round(clamp(l.decayMs ?? 150, 10, 10000)),
    }))
  return {
    ok: layers.length > 0,
    id: String(spec?.id || 'custom-cue').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'custom-cue',
    durationSec: Number(clamp(spec?.durationSec ?? 0.3, 0.04, 15).toFixed(3)),
    layerCount: layers.length,
    layers,
  }
}

/**
 * Converts beat/onset timestamps to frame-indexed SFX placements with 60ms cooldown
 * and optional screen-space stereo pan (xRatio: 0=left, 0.5=center, 1=right).
 */
export function placeSfxEventsOnBeats({
  beatTimesSec = [],
  fps = 30,
  cueId = 'impact-hit',
  cooldownMs = 60,
  xRatio = 0.5,
  duckingFactor = 0.72,
} = {}) {
  const recipe = SFX_CUE_RECIPES[cueId] || SFX_CUE_RECIPES['impact-hit']
  const safeFps = Math.max(1, Math.round(Number(fps) || 30))
  const minGapSec = Math.max(0, Number(cooldownMs) || 60) / 1000
  const pan = Number(clamp((Number(xRatio) - 0.5) * 2, -1, 1).toFixed(3))
  const sorted = (Array.isArray(beatTimesSec) ? beatTimesSec : [])
    .map(t => Number(t))
    .filter(t => Number.isFinite(t) && t >= 0)
    .sort((a, b) => a - b)

  const events = []
  let skippedByCooldown = 0
  let lastTime = -Infinity
  for (const tSec of sorted) {
    if (tSec - lastTime < minGapSec) {
      skippedByCooldown++
      continue
    }
    lastTime = tSec
    events.push({
      cueId: recipe.id,
      timeSec: Number(tSec.toFixed(4)),
      frame: Math.round(tSec * safeFps),
      pan,
      durationSec: recipe.durationSec,
      duckBgmTo: Number(clamp(duckingFactor, 0.1, 1).toFixed(2)),
    })
  }

  return {
    ok: true,
    cueId: recipe.id,
    fps: safeFps,
    placedCount: events.length,
    skippedByCooldown,
    events,
    honestyNotice: 'AI 无法直接听音：本表仅基于数值节拍/响度生成，最终听感与混音须由人类试听确认。',
  }
}
