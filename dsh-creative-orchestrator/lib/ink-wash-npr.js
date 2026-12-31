/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const INK_WASH_DEFAULTS = Object.freeze({
  version: '3.0.199',
  inkLevels: 5,
  advisoryOnly: true,
  hardBlock: false,
  sourceTier: 'prior',
})

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

function sanitizeText(v) {
  return String(v ?? '').replace(/[<>]/g, '').trim().slice(0, 120)
}

export function computeInkLevel(density) {
  if (!isFiniteNumber(density)) return null
  const d = clamp(density, 0, 1)
  return Math.min(4, Math.floor(d * 5))
}

export function computeBleedRadiusPx(diffusivity, seconds) {
  if (!isFiniteNumber(diffusivity) || !isFiniteNumber(seconds)) return null
  if (diffusivity < 0 || seconds < 0) return null
  return Math.sqrt(diffusivity * seconds)
}


const FIELD_BANDS = [["inkDensity", 0, 1, 0.15, 0.95, "墨密度", ""], ["bleedRadiusPx", 0, 80, 2, 28, "洇染半径", " px"], ["dryBrushRatio", 0, 1, 0.05, 0.6, "飞白比例", ""], ["paperAbsorb", 0, 1, 0.3, 0.9, "纸吸水性", ""], ["edgeDarkening", 0, 1, 0.1, 0.7, "边缘积墨", ""]]

export function sanitizeInkWashParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateInkWash(input = {}) {
  const params = sanitizeInkWashParam(input)
  const warnings = []
  const exemptions = []
  const present = FIELD_BANDS.filter(([name]) => isFiniteNumber(params[name]))
  if (present.length === 0) {
    return { status: 'not_evaluated', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
  }
  for (const [name, lo, hi, warnLo, warnHi, label] of FIELD_BANDS) {
    if (!isFiniteNumber(params[name])) continue
    if (params[name] < warnLo || params[name] > warnHi) {
      warnings.push({ code: 'OUT_OF_BAND', field: name, message: label + ' out of advisory band [' + warnLo + ', ' + warnHi + ']: ' + params[name] })
    }
  }
  if (warnings.length && params.declaredIntent) {
    exemptions.push({ code: 'DECLARED_INTENT', message: params.declaredIntent })
    return { status: 'pass', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
  }
  return { status: warnings.length ? 'warn' : 'pass', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
}

export function buildInkWashSnapshot(input = {}) {
  const v = validateInkWash(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}

/**
 * Colorize-reveal quality gate (2026-12-31, from real replica failure):
 * a line-art -> color reveal that only covers ~7% saturated pixels passed
 * visual QA while the reference averaged 57%. Measure, don't eyeball.
 */
export const COLORIZE_GATE = Object.freeze({
  minSaturatedFrac: 0.40, minMeanSaturation: 0.32, minSkyCoverage: 0.85,
  maxBirdWidthFrac: 0.08,
})

export function evaluateColorizeFrame(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const failures = []
  const check = (field, min) => {
    if (!isFiniteNumber(src[field])) failures.push({ code: 'NOT_MEASURED', field })
    else if (src[field] < min) failures.push({ code: 'BELOW_GATE', field, value: src[field], min })
  }
  check('saturatedFrac', COLORIZE_GATE.minSaturatedFrac)
  check('meanSaturation', COLORIZE_GATE.minMeanSaturation)
  check('skyCoverage', COLORIZE_GATE.minSkyCoverage)
  if (isFiniteNumber(src.birdWidthFrac) && src.birdWidthFrac > COLORIZE_GATE.maxBirdWidthFrac) {
    failures.push({ code: 'BIRD_TOO_LARGE', field: 'birdWidthFrac', value: src.birdWidthFrac, max: COLORIZE_GATE.maxBirdWidthFrac })
  }
  return { status: failures.length ? 'fail' : 'pass', failures, gate: COLORIZE_GATE }
}

/** Deterministic noisy radial mask radii with streak spikes (not a plain circle). */
export function noisyRadialMaskRadii(seed = 1, points = 72, baseRadius = 1, roughness = 0.38) {
  let s = (Math.floor(Math.abs(seed)) || 1) >>> 0
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
  const harm = Array.from({ length: 6 }, () => 0.5 + rand() * 0.5)
  const phase = Array.from({ length: 6 }, () => rand() * Math.PI * 2)
  const n = Math.max(12, Math.min(720, Math.floor(points) || 72))
  const R = isFiniteNumber(baseRadius) && baseRadius > 0 ? baseRadius : 1
  const rough = clamp(isFiniteNumber(roughness) ? roughness : 0.38, 0, 0.9)
  return Array.from({ length: n }, (_, i) => {
    const ang = (i / n) * Math.PI * 2
    let m = 1
    for (let k = 0; k < 6; k++) m += (rough / (k + 1)) * Math.sin((k + 2) * ang + phase[k]) * harm[k]
    m += Math.pow(Math.max(0, Math.sin(ang * 23 + phase[0])), 18) * 0.9
    m += Math.pow(Math.max(0, Math.sin(ang * 37 + phase[1])), 24) * 0.7
    return R * Math.max(0.15, m)
  })
}

/** Diagonal hatching line count for a region, so line density is a parameter. */
export function hatchPlan(widthPx, heightPx, spacingPx = 13, angleDeg = 35) {
  if (![widthPx, heightPx, spacingPx].every((v) => isFiniteNumber(v) && v > 0)) return null
  const diag = Math.hypot(widthPx, heightPx)
  return { lineCount: Math.ceil(diag / spacingPx), spacingPx, angleDeg: clamp(angleDeg, 0, 90) }
}

/**
 * Ink-wash NPR generation layer (Round 77, 2026-12-31, from guofeng replica
 * failure + GPT backend review): actual geometry generators a v3 render can
 * consume directly — hatch field, radial colorize mask+streaks, one-point
 * perspective scene layout (six structurally distinct scene templates),
 * depth-dependent camera push with smear, unified per-frame contract, and a
 * three-level conjunctive colorize gate (color cannot compensate for missing
 * perspective/detail). Deterministic: explicit seed, no Math.random/Date.
 */

function seededRand(seed) {
  let s = (Math.floor(Math.abs(isFiniteNumber(seed) ? seed : 1)) || 1) >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}
const r3 = (v) => Math.round(v * 1000) / 1000
const pt = (x, y) => ({ x: r3(x), y: r3(y) })

/** Diagonal hatch line field clipped to a rect region; spacing/width scale
 *  with depth (near = denser), seeded jitter kills the uniform-grid look. */
export function generateHatchField(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const b = src.bounds && typeof src.bounds === 'object' ? src.bounds : {}
  const x0 = isFiniteNumber(b.x) ? b.x : 0, y0 = isFiniteNumber(b.y) ? b.y : 0
  const w = isFiniteNumber(b.width) && b.width > 0 ? b.width : 1280
  const h = isFiniteNumber(b.height) && b.height > 0 ? b.height : 960
  const depth = clamp(isFiniteNumber(src.depth) ? src.depth : 0.7, 0.05, 1)
  const density = clamp(isFiniteNumber(src.density) ? src.density : 0.7, 0.05, 1)
  const angleDeg = clamp(isFiniteNumber(src.angleDeg) ? src.angleDeg : 35, 5, 85)
  const baseSpacing = isFiniteNumber(src.spacingPx) && src.spacingPx > 0 ? src.spacingPx : 7.5
  const spacing = baseSpacing / (0.35 + 0.65 * depth) / (0.4 + 0.6 * density)
  const rand = seededRand(src.seed)
  const ang = (angleDeg * Math.PI) / 180
  const dx = Math.cos(ang), dy = Math.sin(ang)
  const nx = -dy, ny = dx
  const diag = Math.hypot(w, h)
  const count = Math.min(600, Math.max(4, Math.floor(diag / spacing)))
  const region = typeof src.region === 'string' ? src.region.slice(0, 40) : 'field'
  const paths = []
  const spacings = []
  let prevOff = null
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1)
    const off = (t - 0.5) * diag + (rand() - 0.5) * spacing * 0.55
    if (prevOff !== null) spacings.push(Math.abs(off - prevOff))
    prevOff = off
    const cx = x0 + w / 2 + nx * off, cy = y0 + h / 2 + ny * off
    const half = diag / 2
    // clip segment to rect (Liang-Barsky-lite via param bounds)
    let t0 = -half, t1 = half
    for (const [p, q] of [[-dx, cx - x0], [dx, x0 + w - cx], [-dy, cy - y0], [dy, y0 + h - cy]]) {
      if (Math.abs(p) < 1e-9) { if (q < 0) { t0 = 1; t1 = -1 } continue }
      const r = q / p
      if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r)
    }
    if (t1 <= t0) continue
    const bow = (rand() - 0.5) * spacing * 1.6
    const mx = cx + dx * ((t0 + t1) / 2) + nx * bow, my = cy + dy * ((t0 + t1) / 2) + ny * bow
    const a = pt(cx + dx * t0, cy + dy * t0), m = pt(mx, my), z = pt(cx + dx * t1, cy + dy * t1)
    paths.push({
      id: region + '-' + String(paths.length + 1).padStart(3, '0'), region, depth: r3(depth),
      strokeWidth: r3((0.7 + depth * 1.1) * (0.8 + rand() * 0.45)),
      opacity: r3(0.55 + rand() * 0.4),
      d: 'M ' + a.x + ' ' + a.y + ' Q ' + m.x + ' ' + m.y + ' ' + z.x + ' ' + z.y,
    })
  }
  const mean = spacings.length ? spacings.reduce((s, v) => s + v, 0) / spacings.length : 0
  const varc = spacings.length && mean > 0
    ? Math.sqrt(spacings.reduce((s, v) => s + (v - mean) ** 2, 0) / spacings.length) / mean : 0
  return {
    version: 1, seed: Math.floor(Math.abs(src.seed) || 1), region, depth: r3(depth),
    bounds: { x: x0, y: y0, width: w, height: h }, angleDeg, paths,
    statistics: { pathCount: paths.length, spacingPx: r3(spacing), spacingVariance: r3(varc), directionVariance: r3(Math.abs(Math.sin(ang) * Math.cos(ang))) },
  }
}

/** Radial colorize: noisy contour (same seed across frames, progress scales
 *  radius — no flicker) + long directional streaks past the boundary. */
export function generateRadialColorize(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const c = src.center && typeof src.center === 'object' ? src.center : {}
  const cx = isFiniteNumber(c.x) ? c.x : 640, cy = isFiniteNumber(c.y) ? c.y : 480
  const maxRadius = isFiniteNumber(src.maxRadius) && src.maxRadius > 0 ? src.maxRadius : 900
  const progress = clamp(isFiniteNumber(src.progress) ? src.progress : 0.55, 0, 1)
  const seed = Math.floor(Math.abs(src.seed) || 1)
  const radii = noisyRadialMaskRadii(seed, 96, maxRadius * Math.max(0.02, progress), clamp(isFiniteNumber(src.irregularity) ? src.irregularity : 0.38, 0, 0.9))
  const contour = radii.map((r, i) => {
    const a = (i / radii.length) * Math.PI * 2
    return pt(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
  })
  const rand = seededRand(seed * 31 + 7)
  const streakCount = Math.min(160, Math.max(0, Math.floor(isFiniteNumber(src.streakCount) ? src.streakCount : 64)))
  const dominant = isFiniteNumber(src.directionRad) ? src.directionRad : null
  const streaks = []
  for (let i = 0; i < streakCount; i++) {
    const angle = dominant === null ? rand() * Math.PI * 2 : dominant + (rand() - 0.5) * 2.4
    const idx = Math.floor(((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * radii.length) % radii.length
    const start = radii[idx] * (0.55 + rand() * 0.3)
    const len = maxRadius * (0.18 + rand() * 0.5) * Math.max(0.05, progress)
    streaks.push({
      id: 'streak-' + String(i + 1).padStart(3, '0'), angle: r3(angle),
      startRadius: r3(start), endRadius: r3(start + len),
      width: r3(3 + rand() * 9), opacity: r3(0.45 + rand() * 0.5), taper: r3(0.8 + rand() * 0.19),
      seed: seed + i,
    })
  }
  const mean = radii.reduce((s, v) => s + v, 0) / radii.length
  const cv = mean > 0 ? Math.sqrt(radii.reduce((s, v) => s + (v - mean) ** 2, 0) / radii.length) / mean : 0
  return {
    version: 1, seed, progress: r3(progress),
    mask: { center: pt(cx, cy), radii: radii.map(r3), contour, feather: Math.round(10 + progress * 16) },
    streaks,
    statistics: { contourVariation: r3(cv), streakCount: streaks.length, directionalCoverage: r3(streakCount ? Math.min(1, streakCount / 72) : 0) },
  }
}

const SCENE_TEMPLATES = Object.freeze({
  courtyard: { vp: [0.52, 0.40], structures: [['foreground-tree', 'tree', 0.95], ['courtyard-walls', 'walls', 0.7], ['main-hall', 'hall', 0.45], ['distant-roofs', 'roofs', 0.25]] },
  'great-wall': { vp: [0.62, 0.34], structures: [['near-battlements', 'wall', 0.95], ['receding-wall', 'wall', 0.65], ['watchtower', 'tower', 0.5], ['mountain-layers', 'mountains', 0.2]] },
  pavilion: { vp: [0.5, 0.36], structures: [['foreground-columns', 'columns', 0.9], ['pavilion-body', 'pavilion', 0.65], ['multi-level-roof', 'roof', 0.55], ['lake-shore', 'shore', 0.25]] },
  'water-town': { vp: [0.48, 0.42], structures: [['canal-banks', 'canal', 0.9], ['stone-bridge', 'bridge', 0.65], ['waterfront-houses', 'houses', 0.5], ['far-pagoda', 'pagoda', 0.2]] },
  'temple-of-heaven': { vp: [0.5, 0.38], structures: [['axial-steps', 'steps', 0.9], ['circular-terraces', 'terraces', 0.65], ['hall-of-prayer', 'hall', 0.45], ['cypress-rows', 'trees', 0.3]] },
  'forbidden-city': { vp: [0.5, 0.36], structures: [['foreground-gate', 'gate', 0.95], ['layered-palace-roofs', 'roofs', 0.65], ['central-axis', 'axis', 0.5], ['hill-backdrop', 'hill', 0.18]] },
})

/** One-point perspective layout: vanishing point, ground/roof convergence
 *  families, depth-placed structures with near/far scale law. Scene templates
 *  are structurally distinct (ends isomorphic recoloring). */
export function generatePerspectiveLayout(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const vpIn = src.viewport && typeof src.viewport === 'object' ? src.viewport : {}
  const W = isFiniteNumber(vpIn.width) && vpIn.width > 0 ? vpIn.width : 1280
  const H = isFiniteNumber(vpIn.height) && vpIn.height > 0 ? vpIn.height : 960
  const sceneType = typeof src.sceneType === 'string' && SCENE_TEMPLATES[src.sceneType] ? src.sceneType : 'courtyard'
  const tpl = SCENE_TEMPLATES[sceneType]
  const vp = src.vanishingPoint && isFiniteNumber(src.vanishingPoint.x) && isFiniteNumber(src.vanishingPoint.y)
    ? { x: clamp(src.vanishingPoint.x, 0.05, 0.95), y: clamp(src.vanishingPoint.y, 0.05, 0.9) }
    : { x: tpl.vp[0], y: tpl.vp[1] }
  const rand = seededRand(src.seed)
  const vpx = vp.x * W, vpy = vp.y * H
  const scaleAt = (depth) => r3(0.18 + 0.82 * depth * depth)
  const planes = [
    { id: 'ground', depth: 0.9, convergenceGroup: 'ground-plane', corners: [pt(0, H), pt(W, H), pt(vpx + W * 0.06, vpy), pt(vpx - W * 0.06, vpy)] },
    { id: 'roof-band', depth: 0.55, convergenceGroup: 'roof-lines', corners: [pt(0, H * 0.18), pt(W, H * 0.18), pt(vpx + W * 0.04, vpy), pt(vpx - W * 0.04, vpy)] },
    { id: 'sky', depth: 0.1, convergenceGroup: 'sky', corners: [pt(0, 0), pt(W, 0), pt(W, vpy), pt(0, vpy)] },
  ]
  const structures = tpl.structures.map(([id, type, depth], i) => {
    const s = scaleAt(depth)
    const w = W * (0.22 + rand() * 0.2) * s + W * 0.05
    const hgt = H * (0.2 + rand() * 0.22) * s + H * 0.04
    const cx = vpx + (i % 2 === 0 ? -1 : 1) * W * (0.1 + rand() * 0.22) * depth
    const baseY = vpy + (H - vpy) * depth * depth
    return {
      id, type, depth, perspectiveGroup: i === 0 ? 'foreground' : 'architecture',
      detailScale: s, bounds: { x: r3(cx - w / 2), y: r3(baseY - hgt), width: r3(w), height: r3(hgt) },
    }
  })
  return {
    version: 1, sceneType, projection: 'one-point', viewport: { width: W, height: H },
    camera: { vanishingPoint: { x: r3(vp.x), y: r3(vp.y) }, horizonY: r3(vp.y), focalScale: 1 },
    planes, structures,
    statistics: {
      convergenceGroups: 3, depthLayers: new Set(structures.map((s) => s.depth)).size,
      validStructureCount: structures.length,
      nearFarScaleRatio: r3(scaleAt(0.95) / scaleAt(0.2)),
    },
  }
}

/** Depth-dependent camera push (foreground moves most, VP coherent) + smear
 *  along the push direction. Not a global zoom. */
export function composeCameraPush(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const progress = clamp(isFiniteNumber(src.progress) ? src.progress : 0, 0, 1)
  const eased = progress * progress * (3 - 2 * progress)
  const push = clamp(isFiniteNumber(src.pushDistance) ? src.pushDistance : 0.85, 0, 2)
  const depths = Array.isArray(src.depthLayers) && src.depthLayers.length
    ? src.depthLayers.filter(isFiniteNumber).map((d) => clamp(d, 0.02, 1)).slice(0, 24)
    : [0.95, 0.7, 0.5, 0.3, 0.15]
  const fp = src.focalPoint && isFiniteNumber(src.focalPoint.x) ? src.focalPoint : { x: 640, y: 480 }
  const velocity = r3(6 * progress * (1 - progress) * push)
  return {
    version: 1,
    camera: { scale: r3(1 + eased * push * 0.55), translateX: 0, translateY: r3(-eased * push * 18), focalPoint: pt(fp.x, fp.y) },
    depthTransforms: depths.map((depth) => ({
      depth: r3(depth),
      scale: r3(1 + eased * push * (0.12 + depth * depth * 0.95)),
      translateX: r3((fp.x - 640) * eased * depth * 0.1),
      translateY: r3(eased * push * depth * depth * 26),
    })),
    smear: {
      enabled: velocity > 0.02, direction: { x: 0, y: -1 },
      intensity: r3(clamp(velocity * 0.55, 0, 1)), samples: 5, falloff: 0.85,
    },
    motion: { velocity, acceleration: r3((6 - 12 * progress) * push), progress: r3(progress) },
  }
}

/** Unified per-frame contract for the v3 renderer: perspective layout +
 *  hatch detail per structure + radial colorize + camera, one seed family. */
export function generateInkWashFrame(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const seed = Math.floor(Math.abs(src.seed) || 1)
  const time = isFiniteNumber(src.time) ? Math.max(0, src.time) : 0
  const duration = isFiniteNumber(src.duration) && src.duration > 0 ? src.duration : 4
  const progress = clamp(time / duration, 0, 1)
  const layout = generatePerspectiveLayout({ seed, viewport: src.viewport, sceneType: src.sceneType, vanishingPoint: src.vanishingPoint })
  const W = layout.viewport.width, H = layout.viewport.height
  const hatchPaths = []
  layout.structures.forEach((s, i) => {
    const field = generateHatchField({
      seed: seed * 101 + i * 17, bounds: s.bounds, depth: s.depth,
      density: 0.55 + s.depth * 0.45, angleDeg: i % 2 ? 52 : 35, region: s.id,
    })
    hatchPaths.push(...field.paths)
  })
  const ground = generateHatchField({
    seed: seed * 131 + 5, bounds: { x: 0, y: H * layout.camera.horizonY, width: W, height: H * (1 - layout.camera.horizonY) },
    depth: 0.85, density: 0.8, angleDeg: 24, region: 'ground-plane',
  })
  hatchPaths.push(...ground.paths)
  const colorize = generateRadialColorize({
    seed: seed * 7 + 3, center: src.landingPoint || { x: W * 0.52, y: H * 0.42 },
    maxRadius: Math.hypot(W, H) * 0.72, progress: clamp(progress * 1.6, 0, 1),
  })
  const camera = composeCameraPush({
    seed, progress, depthLayers: layout.structures.map((s) => s.depth),
    focalPoint: { x: layout.camera.vanishingPoint.x * W, y: layout.camera.vanishingPoint.y * H },
  })
  return {
    schemaVersion: 1, seed,
    frame: { time: r3(time), progress: r3(progress) },
    scene: { id: layout.sceneType, perspective: layout },
    colorization: { progress: colorize.progress, mask: colorize.mask, streaks: colorize.streaks },
    detail: { hatchPaths },
    camera,
    diagnostics: {
      perspective: layout.statistics,
      detail: { hatchPathCount: hatchPaths.length },
      colorization: colorize.statistics,
      birdWidthFrac: r3(clamp(isFiniteNumber(src.birdWidthFrac) ? src.birdWidthFrac : 0.065, 0.01, 0.3)),
    },
  }
}

/** Three-level conjunctive gate (GPT review 2026-12-31): hard-fail /
 *  borderline / pass per dimension; no aggregate score can override a failed
 *  essential dimension, so v2-style output cannot pass on color alone.
 *  Thresholds: 40% = dev milestone, 50% = production pass, 57% = reference. */
export const COLORIZE_GATE_V2 = Object.freeze({
  saturatedFrac: { failBelow: 0.25, passAt: 0.50, milestone: 0.40, reference: 0.57 },
  meanSaturation: { failBelow: 0.25, passAt: 0.40, reference: 0.447 },
  peakSaturatedFrac: { failBelow: 0.50, passAt: 0.90, reference: 0.998 },
  skyCoverage: { failBelow: 0.70, passAt: 0.95 },
  maskEdgeVisibility: { failAbove: 0.12, passAtMost: 0.04 },
  birdWidthFrac: { failAbove: 0.12, passRange: [0.05, 0.08] },
})

export function evaluateColorizeFrameV2(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const dims = {}
  const band = (field, failBelow, passAt) => {
    if (!isFiniteNumber(src[field])) return { status: 'hard-fail', code: 'NOT_MEASURED', field }
    const v = src[field]
    return { status: v < failBelow ? 'hard-fail' : v >= passAt ? 'pass' : 'borderline', field, value: v, passAt }
  }
  dims.color = band('saturatedFrac', COLORIZE_GATE_V2.saturatedFrac.failBelow, COLORIZE_GATE_V2.saturatedFrac.passAt)
  dims.saturation = band('meanSaturation', COLORIZE_GATE_V2.meanSaturation.failBelow, COLORIZE_GATE_V2.meanSaturation.passAt)
  dims.peak = band('peakSaturatedFrac', COLORIZE_GATE_V2.peakSaturatedFrac.failBelow, COLORIZE_GATE_V2.peakSaturatedFrac.passAt)
  dims.sky = band('skyCoverage', COLORIZE_GATE_V2.skyCoverage.failBelow, COLORIZE_GATE_V2.skyCoverage.passAt)
  dims.transition = !isFiniteNumber(src.maskEdgeVisibility)
    ? { status: 'hard-fail', code: 'NOT_MEASURED', field: 'maskEdgeVisibility' }
    : { status: src.maskEdgeVisibility > 0.12 ? 'hard-fail' : src.maskEdgeVisibility <= 0.04 ? 'pass' : 'borderline', field: 'maskEdgeVisibility', value: src.maskEdgeVisibility }
  dims.bird = !isFiniteNumber(src.birdWidthFrac)
    ? { status: 'hard-fail', code: 'NOT_MEASURED', field: 'birdWidthFrac' }
    : { status: src.birdWidthFrac > 0.12 || src.birdWidthFrac < 0.03 ? 'hard-fail' : src.birdWidthFrac >= 0.05 && src.birdWidthFrac <= 0.08 ? 'pass' : 'borderline', field: 'birdWidthFrac', value: src.birdWidthFrac }
  const p = src.perspective && typeof src.perspective === 'object' ? src.perspective : null
  const groups = p && isFiniteNumber(p.convergenceGroups) ? p.convergenceGroups : 0
  const layers = p && isFiniteNumber(p.depthLayers) ? p.depthLayers : 0
  dims.perspective = !p
    ? { status: 'hard-fail', code: 'NOT_MEASURED', field: 'perspective' }
    : { status: groups >= 2 && layers >= 3 ? 'pass' : groups >= 1 ? 'borderline' : 'hard-fail', field: 'perspective', convergenceGroups: groups, depthLayers: layers }
  dims.detail = !isFiniteNumber(src.hatchPathCount)
    ? { status: 'hard-fail', code: 'NOT_MEASURED', field: 'hatchPathCount' }
    : { status: src.hatchPathCount >= 200 ? 'pass' : src.hatchPathCount >= 60 ? 'borderline' : 'hard-fail', field: 'hatchPathCount', value: src.hatchPathCount }
  const statuses = Object.values(dims).map((d) => d.status)
  const status = statuses.includes('hard-fail') ? 'hard-fail' : statuses.includes('borderline') ? 'borderline' : 'pass'
  return { status, dimensions: dims, gate: COLORIZE_GATE_V2 }
}
