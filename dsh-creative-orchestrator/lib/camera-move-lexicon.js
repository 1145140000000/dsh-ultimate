/**
 * Third-party Reference Notice
 * - Referenced mechanisms: parameterized advanced camera-move lexicon (15 generic camera moves
 *   covering movement/rotation/optical/POV categories, speed/angle/duration/focal/distortion/radius/
 *   easing bands, positive/negative prompt fragments, compatible/conflicting combos, total-duration,
 *   angular-velocity motion-sickness, and focal-length vs distortion consistency checks).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Generic camera-move
 *   terminology ONLY — zero character names, zero work names, zero copied reference-book text/assets,
 *   and zero network calls. Heuristic bands are explicitly marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round3(n) {
  return Math.round(n * 1000) / 1000
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

export function sanitizeCameraMoveParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const CAMERA_MOVE_LEXICON = Object.freeze([
  Object.freeze({
    id: 'fisheye',
    nameZh: '鱼眼',
    nameEn: 'Fisheye',
    category: '光学',
    params: Object.freeze({ focalMmBand: [8, 16], distortionBand: [0.35, 0.9], durationSecBand: [1, 8], speedBand: [0, 0.5], easing: 'ease_in_out' }),
    promptFragment: 'ultra-wide fisheye lens curvature with exaggerated peripheral perspective and close foreground scale',
    negativeFragment: 'flat telephoto compression, unintended straight-line pincushion warp',
    useScenes: Object.freeze(['immersive_closeup', 'skate_action', 'tight_interior']),
    compatibleWith: Object.freeze(['pov', 'handheld', 'dolly_in_out']),
    conflictsWith: Object.freeze(['telephoto_compression']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'whip_pan',
    nameZh: '甩镜',
    nameEn: 'Whip Pan',
    category: '旋转',
    params: Object.freeze({ angleDegBand: [45, 180], angularVelDegSecBand: [180, 720], durationSecBand: [0.15, 0.6], easing: 'ease_in_out_cubic' }),
    promptFragment: 'rapid whip pan sweeping horizontally with clean directional motion blur into next framing',
    negativeFragment: 'sluggish drift pan, muddy multi-ghost smear',
    useScenes: Object.freeze(['transition_cut', 'reaction_swap', 'energy_beat']),
    compatibleWith: Object.freeze(['crash_zoom', 'tracking']),
    conflictsWith: Object.freeze(['static_lock']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'orbit',
    nameZh: '环绕',
    nameEn: 'Orbit',
    category: '移动',
    params: Object.freeze({ angleDegBand: [30, 360], radiusMBand: [1.5, 8], angularVelDegSecBand: [15, 90], durationSecBand: [2, 10], easing: 'linear_or_ease' }),
    promptFragment: 'smooth circular orbit camera circling the centered subject at constant radius and horizon',
    negativeFragment: 'wobbly radial distance drift, jerky angular step',
    useScenes: Object.freeze(['hero_reveal', 'product_360', 'climax_hold']),
    compatibleWith: Object.freeze(['dolly_in_out', 'pedestal']),
    conflictsWith: Object.freeze(['whip_pan']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'dolly_in_out',
    nameZh: '推轨',
    nameEn: 'Dolly In/Out',
    category: '移动',
    params: Object.freeze({ speedMSecBand: [0.2, 2.0], focalMmBand: [24, 85], durationSecBand: [1.5, 8], direction: 'in_or_out', easing: 'ease_in_out' }),
    promptFragment: 'steady dolly track push-in/pull-out along lens axis maintaining parallax depth progression',
    negativeFragment: 'flat digital crop zoom lacking parallax shift',
    useScenes: Object.freeze(['tension_build', 'reveal_pullback', 'product_hero']),
    compatibleWith: Object.freeze(['orbit', 'pedestal', 'tilt']),
    conflictsWith: Object.freeze(['dolly_zoom']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'truck',
    nameZh: '横移',
    nameEn: 'Truck',
    category: '移动',
    params: Object.freeze({ speedMSecBand: [0.3, 2.5], durationSecBand: [1.5, 8], direction: 'left_or_right', easing: 'ease_in_out' }),
    promptFragment: 'lateral truck camera slide parallel to subject plane revealing layered foreground parallax',
    negativeFragment: 'diagonal unintended drift, horizon roll wobble',
    useScenes: Object.freeze(['walk_along', 'showcase_row', 'establishing_pan']),
    compatibleWith: Object.freeze(['tracking', 'pedestal']),
    conflictsWith: Object.freeze(['static_lock']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'pedestal',
    nameZh: '升降',
    nameEn: 'Pedestal',
    category: '移动',
    params: Object.freeze({ speedMSecBand: [0.2, 1.5], durationSecBand: [1.5, 7], direction: 'up_or_down', easing: 'ease_in_out' }),
    promptFragment: 'vertical pedestal elevation keeping lens pitch steady while shifting foreground perspective',
    negativeFragment: 'tilting substitute masquerading as vertical travel',
    useScenes: Object.freeze(['reveal_height', 'tabletop_rise', 'ending_lift']),
    compatibleWith: Object.freeze(['orbit', 'dolly_in_out', 'truck']),
    conflictsWith: Object.freeze(['whip_pan']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'pan',
    nameZh: '摇镜',
    nameEn: 'Pan',
    category: '旋转',
    params: Object.freeze({ angleDegBand: [15, 160], angularVelDegSecBand: [10, 60], durationSecBand: [1.5, 8], direction: 'left_or_right', easing: 'ease_in_out' }),
    promptFragment: 'controlled horizontal tripod pan sweeping smoothly across the environment with level horizon',
    negativeFragment: 'stuttering cadence judder, abrupt end slam',
    useScenes: Object.freeze(['landscape_scan', 'group_intro', 'scene_bridge']),
    compatibleWith: Object.freeze(['tilt', 'tracking']),
    conflictsWith: Object.freeze(['whip_pan']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'tilt',
    nameZh: '俯仰',
    nameEn: 'Tilt',
    category: '旋转',
    params: Object.freeze({ angleDegBand: [15, 120], angularVelDegSecBand: [10, 55], durationSecBand: [1.5, 7], direction: 'up_or_down', easing: 'ease_in_out' }),
    promptFragment: 'vertical camera tilt pivoting cleanly on locked axis to reveal full subject scale',
    negativeFragment: 'unintended lateral yaw drift, shaky tilt bounce',
    useScenes: Object.freeze(['architecture_reveal', 'character_head_to_toe', 'sky_cut']),
    compatibleWith: Object.freeze(['pan', 'dolly_in_out']),
    conflictsWith: Object.freeze(['whip_pan']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'dutch_angle',
    nameZh: '荷兰角',
    nameEn: 'Dutch Angle',
    category: '视角',
    params: Object.freeze({ rollDegBand: [8, 35], durationSecBand: [1, 6], easing: 'hold_or_slow_roll' }),
    promptFragment: 'intentional rolled Dutch angle horizon creating dynamic tension and diagonal composition',
    negativeFragment: 'accidental crooked horizon lacking compositional intent',
    useScenes: Object.freeze(['conflict_beat', 'disorientation', 'stylized_action']),
    compatibleWith: Object.freeze(['handheld', 'crash_zoom', 'tracking']),
    conflictsWith: Object.freeze(['strict_level_horizon']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'dolly_zoom',
    nameZh: '希区柯克变焦',
    nameEn: 'Dolly Zoom',
    category: '光学',
    params: Object.freeze({ focalMmBand: [24, 100], distortionBand: [-0.08, 0.08], durationSecBand: [1.5, 6], easing: 'ease_in_out' }),
    promptFragment: 'counter-balanced dolly zoom warping background depth perspective while foreground subject scale holds steady',
    negativeFragment: 'desynced subject size pop, jittery zoom hunting',
    useScenes: Object.freeze(['shock_realization', 'tension_peak', 'dramatic_isolate']),
    compatibleWith: Object.freeze(['static_lock']),
    conflictsWith: Object.freeze(['dolly_in_out', 'whip_pan']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'tracking',
    nameZh: '跟拍',
    nameEn: 'Tracking',
    category: '移动',
    params: Object.freeze({ speedMSecBand: [0.5, 4.0], durationSecBand: [2, 12], easing: 'follow_damp' }),
    promptFragment: 'fluid tracking camera matching subject velocity with stabilized framing and parallax background',
    negativeFragment: 'subject clipping frame edge, jerky speed mismatch',
    useScenes: Object.freeze(['run_sequence', 'vehicle_follow', 'walk_and_talk']),
    compatibleWith: Object.freeze(['truck', 'handheld', 'pan']),
    conflictsWith: Object.freeze(['static_lock']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'aerial_dive',
    nameZh: '航拍俯冲',
    nameEn: 'Aerial Dive',
    category: '移动',
    params: Object.freeze({ speedMSecBand: [3, 18], angleDegBand: [35, 85], durationSecBand: [1.5, 6], easing: 'ease_in_quad' }),
    promptFragment: 'high-altitude aerial dive plunging smoothly downward toward focal target with wide spatial reveal',
    negativeFragment: 'nauseating rapid roll spin, abrupt floor collision stop',
    useScenes: Object.freeze(['city_entry', 'landscape_climax', 'event_opener']),
    compatibleWith: Object.freeze(['tracking', 'tilt']),
    conflictsWith: Object.freeze(['static_lock', 'dolly_zoom']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'pov',
    nameZh: '第一人称',
    nameEn: 'POV',
    category: '视角',
    params: Object.freeze({ focalMmBand: [18, 35], distortionBand: [0, 0.25], durationSecBand: [1, 10], easing: 'natural_sway' }),
    promptFragment: 'first-person eye-level POV framing with subtle grounded head-motion cadence',
    negativeFragment: 'floating robotic glide, clipped unintended nose/brow geometry',
    useScenes: Object.freeze(['immersion_intro', 'unboxing_hands', 'corridor_walk']),
    compatibleWith: Object.freeze(['fisheye', 'handheld', 'tracking']),
    conflictsWith: Object.freeze(['orbit']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'handheld',
    nameZh: '手持',
    nameEn: 'Handheld',
    category: '视角',
    params: Object.freeze({ angularVelDegSecBand: [2, 25], durationSecBand: [1, 12], easing: 'organic_micro_shake' }),
    promptFragment: 'organic handheld camera micro-breathing adding documentary immediacy while keeping subject legible',
    negativeFragment: 'violent unusable shaking, rolling-shutter jello warp',
    useScenes: Object.freeze(['documentary_feel', 'urgent_action', 'close_dialogue']),
    compatibleWith: Object.freeze(['pov', 'tracking', 'dutch_angle', 'fisheye']),
    conflictsWith: Object.freeze(['strict_level_horizon']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'crash_zoom',
    nameZh: '变焦推近',
    nameEn: 'Crash Zoom',
    category: '光学',
    params: Object.freeze({ focalMmBand: [24, 135], durationSecBand: [0.2, 0.9], easing: 'ease_out_expo' }),
    promptFragment: 'snap crash zoom rapidly magnifying key focal detail with crisp settling hold',
    negativeFragment: 'slow indecisive creep, blurry unfocused arrival',
    useScenes: Object.freeze(['punchline_beat', 'alert_detail', 'action_emphasis']),
    compatibleWith: Object.freeze(['whip_pan', 'dutch_angle']),
    conflictsWith: Object.freeze(['slow_contemplative_hold']),
    sourceTier: 'prior',
  }),
])

export function lookupCameraMove(query) {
  const q = sanitizeCameraMoveParam(query ?? '', 80).toLowerCase()
  if (!q) return null
  return (
    CAMERA_MOVE_LEXICON.find(
      (m) => m.id === q || m.nameZh.toLowerCase() === q || m.nameEn.toLowerCase() === q
    ) || null
  )
}

export function filterCameraMovesByCategory(category) {
  const c = sanitizeCameraMoveParam(category ?? '', 32).toLowerCase()
  if (!c) return [...CAMERA_MOVE_LEXICON]
  return CAMERA_MOVE_LEXICON.filter((m) => m.category.toLowerCase() === c)
}

export function validateCameraMoveCombo(selection = [], opts = {}) {
  const list = Array.isArray(selection) ? selection : []
  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_selection',
      sourceTier: 'prior',
      count: 0,
      totalDurationSec: 0,
      conflicts: [],
      declaredIntent: null,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const maxTotalDurationSec = toFiniteNumber(cfg.maxTotalDurationSec) ?? 12
  const maxAngularVelDegSec = toFiniteNumber(cfg.maxAngularVelDegSec) ?? 360
  const declaredIntent = sanitizeCameraMoveParam(cfg.declaredIntent ?? '', 120) || null

  const entries = []
  const warnings = []
  let totalDurationSec = 0

  for (const item of list) {
    const rawId = isPlainObject(item) ? item.id ?? item.name : item
    const entry = lookupCameraMove(rawId)
    if (!entry) {
      warnings.push({ type: 'unknown_camera_move', query: sanitizeCameraMoveParam(rawId, 64) })
      continue
    }
    const dur = isPlainObject(item) ? toFiniteNumber(item.durationSec) : null
    const angVel = isPlainObject(item) ? toFiniteNumber(item.angularVelDegSec) : null
    const focalMm = isPlainObject(item) ? toFiniteNumber(item.focalMm) : null
    const distortion = isPlainObject(item) ? toFiniteNumber(item.distortion) : null

    if (dur !== null && dur > 0) totalDurationSec += dur
    if (angVel !== null && angVel > maxAngularVelDegSec) {
      warnings.push({
        type: 'angular_velocity_motion_sickness_risk',
        moveId: entry.id,
        angularVelDegSec: angVel,
        maxAngularVelDegSec,
      })
    }
    // Consistency check: telephoto (>=70mm) should not carry strong fisheye barrel distortion (>=0.25)
    // and ultra-wide fisheye (<=16mm) should not claim zero distortion when distortion is explicitly 0
    if (focalMm !== null && distortion !== null) {
      if (focalMm >= 70 && distortion >= 0.25) {
        warnings.push({
          type: 'focal_distortion_inconsistency',
          moveId: entry.id,
          focalMm,
          distortion,
          reason: 'telephoto_with_heavy_barrel_distortion',
        })
      } else if (entry.id === 'fisheye' && focalMm <= 16 && distortion < 0.15) {
        warnings.push({
          type: 'focal_distortion_inconsistency',
          moveId: entry.id,
          focalMm,
          distortion,
          reason: 'fisheye_missing_barrel_distortion',
        })
      }
    }

    entries.push(entry)
  }

  totalDurationSec = round3(totalDurationSec)
  if (totalDurationSec > maxTotalDurationSec) {
    warnings.push({
      type: 'total_duration_exceeded',
      totalDurationSec,
      maxTotalDurationSec,
    })
  }

  const idSet = new Set(entries.map((e) => e.id))
  const conflicts = []
  for (const entry of entries) {
    for (const c of entry.conflictsWith) {
      if (idSet.has(c)) {
        const pair = [entry.id, c].sort().join('+')
        if (!conflicts.includes(pair)) {
          conflicts.push(pair)
          warnings.push({ type: 'camera_move_conflict', pair })
        }
      }
    }
  }

  const externalTags = Array.isArray(cfg.externalTags)
    ? cfg.externalTags.map((x) => sanitizeCameraMoveParam(x, 48).toLowerCase()).filter(Boolean)
    : []
  for (const entry of entries) {
    for (const c of entry.conflictsWith) {
      if (externalTags.includes(c)) {
        const pair = `${entry.id}+${c}`
        conflicts.push(pair)
        warnings.push({ type: 'camera_move_context_conflict', pair })
      }
    }
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    count: entries.length,
    totalDurationSec,
    maxTotalDurationSec,
    conflicts,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function composeCameraMovePrompts(selection = [], opts = {}) {
  const list = Array.isArray(selection) ? selection : []
  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_selection',
      sourceTier: 'prior',
      positivePrompt: '',
      negativePrompt: '',
      positiveFragments: [],
      negativeFragments: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const pos = []
  const neg = []
  for (const item of list) {
    const rawId = isPlainObject(item) ? item.id ?? item.name : item
    const entry = lookupCameraMove(rawId)
    if (!entry) continue
    pos.push(entry.promptFragment)
    neg.push(entry.negativeFragment)
  }

  return {
    status: pos.length > 0 ? 'ok' : 'not_evaluated',
    sourceTier: 'prior',
    positiveFragments: pos,
    negativeFragments: neg,
    positivePrompt: sanitizeCameraMoveParam(pos.join(', '), 800),
    negativePrompt: sanitizeCameraMoveParam(neg.join(', '), 800),
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildCameraMoveSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const selection = Array.isArray(spec.selection) ? spec.selection : []
  const combo = validateCameraMoveCombo(selection, opts.combo ?? opts)
  const prompts = composeCameraMovePrompts(selection, opts.prompts ?? opts)
  const categories = [...new Set(CAMERA_MOVE_LEXICON.map((m) => m.category))]

  return {
    version: '3.0.130',
    module: 'camera-move-lexicon',
    sourceTier: 'prior',
    lexiconCount: CAMERA_MOVE_LEXICON.length,
    categories,
    advisoryOnly: true,
    hardBlock: false,
    evaluation: {
      combo,
      prompts,
    },
  }
}
