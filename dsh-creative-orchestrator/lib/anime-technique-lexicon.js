/**
 * Third-party Reference Notice
 * - Referenced mechanisms: generic anime visual-technique lexicon with parameterized control bands
 *   (strength 0-1, frame duration, applicable fps, line-width/color-band hints, positive/negative
 *   prompt fragments, compatible/conflicting combinations, and impact-frame duration guardrails).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Uses generic technique
 *   names ONLY — zero character names, zero work/franchise names, zero artist names, zero copied
 *   reference-book text/assets, and zero network calls. Heuristics are marked `sourceTier: 'prior'`.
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

export function sanitizeAnimeTechniqueParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const ANIME_TECHNIQUE_LEXICON = Object.freeze([
  Object.freeze({
    id: 'cel_shading',
    nameZh: '赛璐璐平涂',
    nameEn: 'Cel Shading',
    category: '上色',
    params: Object.freeze({ strengthBand: [0.4, 1.0], colorStepsBand: [2, 4], durationFramesBand: null, fpsBand: [12, 24] }),
    promptFragment: 'flat cel shading with crisp stepped shadow boundaries and minimal gradient blending',
    negativeFragment: 'muddy airbrush blending, photorealistic subsurface noise',
    useScenes: Object.freeze(['character_shot', 'action_cut', 'title_card']),
    compatibleWith: Object.freeze(['impact_frames', 'bold_outline', 'rim_light']),
    conflictsWith: Object.freeze(['photoreal_shading']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'smear_frames',
    nameZh: '拉伸帧',
    nameEn: 'Smear Frames',
    category: '动态',
    params: Object.freeze({ strengthBand: [0.3, 0.9], durationFramesBand: [1, 3], fpsBand: [12, 24] }),
    promptFragment: 'directional motion smear frame elongating silhouette along velocity arc',
    negativeFragment: 'unintended double exposure ghosting, static rigid limb blur',
    useScenes: Object.freeze(['fast_pan', 'strike_action', 'snap_turn']),
    compatibleWith: Object.freeze(['speed_lines', 'squash_and_stretch', 'impact_frames']),
    conflictsWith: Object.freeze(['hold_frame']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'impact_frames',
    nameZh: '黑白冲击帧',
    nameEn: 'Impact Frames',
    category: '光影',
    params: Object.freeze({ strengthBand: [0.6, 1.0], durationFramesBand: [1, 4], fpsBand: [12, 24] }),
    promptFragment: 'high-contrast monochrome impact frame flashing radial silhouette energy',
    negativeFragment: 'prolonged strobe washout, muddy midtone fog',
    useScenes: Object.freeze(['climax_hit', 'reveal_beat', 'transition_punch']),
    compatibleWith: Object.freeze(['cel_shading', 'focus_lines', 'smear_frames']),
    conflictsWith: Object.freeze(['soft_pastel_wash']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'limited_animation',
    nameZh: '有限动画',
    nameEn: 'Limited Animation',
    category: '动态',
    params: Object.freeze({ strengthBand: [0.3, 1.0], durationFramesBand: [2, 3], fpsBand: [8, 12], holdOnTwosOrThrees: Object.freeze([2, 3]) }),
    promptFragment: 'classic limited animation cadence stepped on twos or threes with strong key poses',
    negativeFragment: 'over-interpolated rubbery tweening, uneven frame jitter',
    useScenes: Object.freeze(['dialogue_cut', 'stylized_action', 'reaction_beat']),
    compatibleWith: Object.freeze(['hold_frame', 'cel_shading', 'bold_outline']),
    conflictsWith: Object.freeze(['fluid_60fps_interp']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'speed_lines',
    nameZh: '速度线',
    nameEn: 'Speed Lines',
    category: '线条',
    params: Object.freeze({ strengthBand: [0.2, 0.9], lineWidthPxBand: [1, 5], durationFramesBand: [4, 24], fpsBand: [12, 24] }),
    promptFragment: 'parallel directional speed lines emphasizing lateral acceleration and depth',
    negativeFragment: 'cluttered tangled strokes obscuring subject silhouette',
    useScenes: Object.freeze(['chase_cut', 'dash_entry', 'fast_scroll']),
    compatibleWith: Object.freeze(['smear_frames', 'bold_outline', 'cel_shading']),
    conflictsWith: Object.freeze(['calm_still_life']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'focus_lines',
    nameZh: '集中线',
    nameEn: 'Focus Lines',
    category: '构图',
    params: Object.freeze({ strengthBand: [0.3, 0.95], lineWidthPxBand: [1, 6], durationFramesBand: [3, 18], fpsBand: [12, 24] }),
    promptFragment: 'radial focus lines converging cleanly toward the primary focal subject',
    negativeFragment: 'off-center distracting lines cutting across key face detail',
    useScenes: Object.freeze(['shock_reaction', 'emphasis_beat', 'reveal_zoom']),
    compatibleWith: Object.freeze(['impact_frames', 'bold_outline', 'screentone']),
    conflictsWith: Object.freeze(['minimal_negative_space']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'screentone',
    nameZh: '网点纸',
    nameEn: 'Screentone',
    category: '上色',
    params: Object.freeze({ strengthBand: [0.2, 0.85], dotDensityBand: [20, 85], durationFramesBand: null, fpsBand: [12, 24] }),
    promptFragment: 'crisp halftone screentone pattern shading shadow planes without moire',
    negativeFragment: 'heavy moire aliasing, muddy low-resolution dot smear',
    useScenes: Object.freeze(['monochrome_cut', 'flashback', 'comic_panel']),
    compatibleWith: Object.freeze(['bold_outline', 'focus_lines', 'cel_shading']),
    conflictsWith: Object.freeze(['glossy_3d_render']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'bold_outline',
    nameZh: '粗描边',
    nameEn: 'Bold Outline',
    category: '线条',
    params: Object.freeze({ strengthBand: [0.3, 1.0], lineWidthPxBand: [2, 8], durationFramesBand: null, fpsBand: [12, 24] }),
    promptFragment: 'confident bold ink contour outline separating foreground subject cleanly from background',
    negativeFragment: 'broken sketchy hairline gaps, inconsistent stroke jitter',
    useScenes: Object.freeze(['hero_pose', 'icon_card', 'high_readability_cut']),
    compatibleWith: Object.freeze(['cel_shading', 'screentone', 'chibi_deformation']),
    conflictsWith: Object.freeze(['lineless_painterly']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'squash_and_stretch',
    nameZh: '挤压拉伸',
    nameEn: 'Squash and Stretch',
    category: '动态',
    params: Object.freeze({ strengthBand: [0.2, 0.85], durationFramesBand: [2, 8], fpsBand: [12, 24] }),
    promptFragment: 'volume-preserving squash and stretch deformation conveying elastic weight and recoil',
    negativeFragment: 'uncontrolled volume loss, stiff non-responsive impact',
    useScenes: Object.freeze(['jump_land', 'bounce_fx', 'comedy_beat']),
    compatibleWith: Object.freeze(['anticipation', 'smear_frames', 'chibi_deformation']),
    conflictsWith: Object.freeze(['rigid_cad_realism']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'anticipation',
    nameZh: '预备动作',
    nameEn: 'Anticipation',
    category: '动态',
    params: Object.freeze({ strengthBand: [0.3, 0.9], durationFramesBand: [3, 12], fpsBand: [12, 24] }),
    promptFragment: 'readable coiled anticipation wind-up pose immediately preceding primary action',
    negativeFragment: 'abrupt teleport motion lacking preparatory silhouette',
    useScenes: Object.freeze(['action_setup', 'jump_takeoff', 'gesture_emphasis']),
    compatibleWith: Object.freeze(['squash_and_stretch', 'limited_animation', 'hold_frame']),
    conflictsWith: Object.freeze(['zero_windup_cut']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'hold_frame',
    nameZh: '定格',
    nameEn: 'Hold Frame',
    category: '动态',
    params: Object.freeze({ strengthBand: [0.3, 1.0], durationFramesBand: [4, 24], fpsBand: [12, 24] }),
    promptFragment: 'deliberate held keyframe pause preserving dramatic pose readability',
    negativeFragment: 'accidental frozen video glitch, stale unplanned dead air',
    useScenes: Object.freeze(['dramatic_pause', 'reaction_beat', 'end_pose']),
    compatibleWith: Object.freeze(['limited_animation', 'focus_lines', 'anticipation']),
    conflictsWith: Object.freeze(['smear_frames']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'rim_light',
    nameZh: '逆光轮廓',
    nameEn: 'Rim Light',
    category: '光影',
    params: Object.freeze({ strengthBand: [0.25, 0.95], colorStepsBand: [1, 2], durationFramesBand: null, fpsBand: [12, 24] }),
    promptFragment: 'sharp backlit rim highlight tracing subject edge silhouette against darker backdrop',
    negativeFragment: 'overblown white edge clipping, flat unlit silhouette merge',
    useScenes: Object.freeze(['night_scene', 'dramatic_entry', 'product_hero']),
    compatibleWith: Object.freeze(['cel_shading', 'background_painting', 'bold_outline']),
    conflictsWith: Object.freeze(['flat_ambient_only']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'background_painting',
    nameZh: '背景美术',
    nameEn: 'Background Painting',
    category: '构图',
    params: Object.freeze({ strengthBand: [0.3, 0.95], colorStepsBand: [4, 12], durationFramesBand: null, fpsBand: [12, 24] }),
    promptFragment: 'layered atmospheric painted background separating foreground plane via value contrast',
    negativeFragment: 'overly noisy background competing with foreground subject readability',
    useScenes: Object.freeze(['establishing_shot', 'wide_vista', 'emotional_beat']),
    compatibleWith: Object.freeze(['rim_light', 'cel_shading', 'limited_animation']),
    conflictsWith: Object.freeze(['solid_blank_void']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'chibi_deformation',
    nameZh: 'Q版变形',
    nameEn: 'Chibi Deformation',
    category: '构图',
    params: Object.freeze({ strengthBand: [0.4, 1.0], durationFramesBand: null, fpsBand: [12, 24] }),
    promptFragment: 'compact super-deformed chibi proportions with enlarged head and simplified expressive shapes',
    negativeFragment: 'uncanny hybrid realistic anatomy mixed into deformed silhouette',
    useScenes: Object.freeze(['comedy_cut', 'mascot_card', 'reaction_insert']),
    compatibleWith: Object.freeze(['bold_outline', 'squash_and_stretch', 'cel_shading']),
    conflictsWith: Object.freeze(['realistic_proportions']),
    sourceTier: 'prior',
  }),
])

export function lookupAnimeTechnique(query) {
  const q = sanitizeAnimeTechniqueParam(query ?? '', 80).toLowerCase()
  if (!q) return null
  return (
    ANIME_TECHNIQUE_LEXICON.find(
      (t) => t.id === q || t.nameZh.toLowerCase() === q || t.nameEn.toLowerCase() === q
    ) || null
  )
}

export function filterAnimeTechniquesByCategory(category) {
  const c = sanitizeAnimeTechniqueParam(category ?? '', 32).toLowerCase()
  if (!c) return [...ANIME_TECHNIQUE_LEXICON]
  return ANIME_TECHNIQUE_LEXICON.filter((t) => t.category.toLowerCase() === c)
}

export function validateAnimeTechniqueCombo(selection = [], opts = {}) {
  const list = Array.isArray(selection) ? selection : []
  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_selection',
      sourceTier: 'prior',
      count: 0,
      totalStrength: 0,
      conflicts: [],
      declaredIntent: null,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const maxTotalStrength = toFiniteNumber(cfg.maxTotalStrength) ?? 2.4
  const maxImpactFrames = toFiniteNumber(cfg.maxImpactFrames) ?? 4
  const declaredIntent = sanitizeAnimeTechniqueParam(cfg.declaredIntent ?? '', 120) || null

  const entries = []
  const warnings = []
  let totalStrength = 0

  for (const item of list) {
    const rawId = isPlainObject(item) ? item.id ?? item.name : item
    const entry = lookupAnimeTechnique(rawId)
    if (!entry) {
      warnings.push({ type: 'unknown_technique', query: sanitizeAnimeTechniqueParam(rawId, 64) })
      continue
    }
    const strength = isPlainObject(item) ? (toFiniteNumber(item.strength) ?? 0.6) : 0.6
    const durationFrames = isPlainObject(item) ? toFiniteNumber(item.durationFrames) : null
    totalStrength += strength
    entries.push({ entry, strength, durationFrames })

    if (entry.id === 'impact_frames' && durationFrames !== null && durationFrames > maxImpactFrames) {
      warnings.push({
        type: 'impact_frames_duration_exceeded',
        durationFrames,
        maxImpactFrames,
      })
    }
  }

  totalStrength = round3(totalStrength)
  if (totalStrength > maxTotalStrength) {
    warnings.push({
      type: 'strength_sum_overload',
      totalStrength,
      maxTotalStrength,
    })
  }

  const idSet = new Set(entries.map((e) => e.entry.id))
  const conflicts = []
  for (const { entry } of entries) {
    for (const c of entry.conflictsWith) {
      if (idSet.has(c)) {
        const pair = [entry.id, c].sort().join('+')
        if (!conflicts.includes(pair)) {
          conflicts.push(pair)
          warnings.push({ type: 'technique_conflict', pair })
        }
      }
    }
  }

  // External style flag check (e.g. realistic_proportions vs chibi_deformation)
  const externalTags = Array.isArray(cfg.externalTags)
    ? cfg.externalTags.map((x) => sanitizeAnimeTechniqueParam(x, 48).toLowerCase()).filter(Boolean)
    : []
  for (const { entry } of entries) {
    for (const c of entry.conflictsWith) {
      if (externalTags.includes(c)) {
        const pair = `${entry.id}+${c}`
        conflicts.push(pair)
        warnings.push({ type: 'technique_context_conflict', pair })
      }
    }
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    count: entries.length,
    totalStrength,
    maxTotalStrength,
    conflicts,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function composeAnimeTechniquePrompts(selection = [], opts = {}) {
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
    const entry = lookupAnimeTechnique(rawId)
    if (!entry) continue
    pos.push(entry.promptFragment)
    neg.push(entry.negativeFragment)
  }

  return {
    status: pos.length > 0 ? 'ok' : 'not_evaluated',
    sourceTier: 'prior',
    positiveFragments: pos,
    negativeFragments: neg,
    positivePrompt: sanitizeAnimeTechniqueParam(pos.join(', '), 800),
    negativePrompt: sanitizeAnimeTechniqueParam(neg.join(', '), 800),
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildAnimeTechniqueSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const selection = Array.isArray(spec.selection) ? spec.selection : []
  const combo = validateAnimeTechniqueCombo(selection, opts.combo ?? opts)
  const prompts = composeAnimeTechniquePrompts(selection, opts.prompts ?? opts)

  const categories = [...new Set(ANIME_TECHNIQUE_LEXICON.map((t) => t.category))]

  return {
    version: '3.0.129',
    module: 'anime-technique-lexicon',
    sourceTier: 'prior',
    lexiconCount: ANIME_TECHNIQUE_LEXICON.length,
    categories,
    advisoryOnly: true,
    hardBlock: false,
    evaluation: {
      combo,
      prompts,
    },
  }
}
