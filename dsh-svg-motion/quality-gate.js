/**
 * Hard production-evidence gate shared by the scoring tool and tests.
 * Missing measurements never silently pass.
 */
export function judgeCraftEvidence(raw) {
  const ev = raw && typeof raw === 'object' ? raw : {}
  const ratio = (v, min, max = 1) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
  const fields = [
    ['shotCount', '镜头数', (v) => Number.isInteger(v) && v >= 1],
    ['cameraTargetCoverage', '镜头目标覆盖率', (v) => ratio(v, 0.999)],
    ['lyricsCollisions', '歌词/字幕碰撞数', (v) => Number.isInteger(v) && v === 0],
    ['geometrySceneCount', '几何场景数', (v) => Number.isInteger(v) && v >= 0],
    ['geometryAxisCoverage', '几何坐标轴覆盖率', (v) => ratio(v, 0.999)],
    ['geometryTickCoverage', '几何刻度覆盖率', (v) => ratio(v, 0.999)],
    ['geometryAnimatedMeasureCoverage', '几何动态测量覆盖率', (v) => ratio(v, 0.999)],
    ['storyboardTransitionRatio', '分镜式转场比例', (v) => ratio(v, 0.8)],
    ['hardCutRatio', '硬切比例', (v) => ratio(v, 0, 0.2)],
  ]
  const metrics = fields.map(([key, label, pass]) => {
    const known = typeof ev[key] === 'number' && Number.isFinite(ev[key])
    return { key, label, value: known ? ev[key] : null, pass: known ? pass(ev[key]) : null }
  })
  const by = Object.fromEntries(metrics.map((m) => [m.key, m]))
  // No geometry content: axis/tick/dynamic-measure coverage is explicitly N/A.
  if (by.geometrySceneCount.value === 0) {
    for (const key of ['geometryAxisCoverage', 'geometryTickCoverage', 'geometryAnimatedMeasureCoverage']) {
      by[key].pass = true
      by[key].value = '不适用'
    }
  }
  const missing = metrics.filter((m) => m.value === null).map((m) => m.key)
  const failed = metrics.filter((m) => m.pass === false).map((m) => m.key)
  return {
    metrics, missing, failed,
    verdict: missing.length ? 'incomplete' : failed.length ? 'fail' : 'pass',
    rules: {
      camera: '每个镜头都必须写清摄影机运动的目标对象或叙事目的（覆盖率至少 99.9%）',
      text: '歌词/字幕与关键主体不得碰撞（碰撞数 0）',
      geometry: '出现几何/科学图形时必须有坐标轴、刻度和动态测量（增长/扫过/计数）',
      transitions: '分镜式转场比例至少 80%，硬切比例不高于 20%；有语义理由的例外需写入分镜备注',
    },
  }
}

/**
 * Gate the six evidence metrics assembled by index.js: at least two of the four
 * perceptible post-FX measures, readable luma window, and zero text collisions.
 */
export function judgePostFxEvidence(metrics) {
  const rows = Array.isArray(metrics) ? metrics : []
  const by = Object.fromEntries(rows.filter((item) => item && item.key).map((item) => [item.key, item]))
  const requiredKeys = ['bloomDelta', 'chromaSplit', 'grainDelta', 'dofRatio', 'lumaMean', 'textCollisions']
  const missing = requiredKeys.filter((key) => !by[key] || by[key].value === null || by[key].value === undefined || by[key].pass === null || by[key].pass === undefined)
  const hard = rows.filter((item) => item && item.group === 'hard')
  const hardPassCount = hard.filter((item) => item.pass === true).length
  const textPass = !!(by.textCollisions && by.textCollisions.pass === true)
  const lumaPass = !!(by.lumaMean && by.lumaMean.pass === true)
  const failed = []
  if (missing.length === 0) {
    if (hardPassCount < 2) failed.push('postfxEffects')
    if (!textPass) failed.push('textCollisions')
    if (!lumaPass) failed.push('lumaMean')
  }
  return {
    missing,
    failed,
    hardPassCount,
    requiredEffects: 2,
    textPass,
    lumaPass,
    verdict: missing.length ? 'incomplete' : failed.length ? 'fail' : 'pass',
    rules: {
      postfx: 'bloom / chroma / grain / dof 四项中至少两项达到量化门槛',
      text: '文本包围盒碰撞数必须为 0',
      luma: '全画面均值必须落在当前后处理暗部纪律区间',
    },
  }
}

const BANNED_NEON_HEX = new Set([
  '#ff00ff', '#00ffff', '#39ff14', '#ff073a', '#fe019a', '#0ff0fc', '#bc13fe',
])

/**
 * Validate palette discipline (no hardcoded rainbow/neon clutter unless explicitly allowed)
 * and audio loudness alignment (-14.0 LUFS ±1.5 LU, true peak <= -1.0 dBTP).
 */
export function judgePaletteAndLoudness({
  palette = [],
  integratedLufs = null,
  truePeakDbtp = null,
  allowRainbowNeon = false,
} = {}) {
  const colors = Array.isArray(palette)
    ? palette.map((c) => String(c || '').trim().toLowerCase()).filter(Boolean)
    : []
  const violations = []
  const flaggedNeon = colors.filter((c) => BANNED_NEON_HEX.has(c))
  if (!allowRainbowNeon && flaggedNeon.length > 0) {
    violations.push(`banned_neon_hex:${flaggedNeon.join(',')}`)
  }
  if (!allowRainbowNeon && colors.length >= 6) {
    const distinct = new Set(colors).size
    if (distinct >= 6) {
      violations.push(`excessive_palette_count:${distinct}`)
    }
  }
  const hasLufs = typeof integratedLufs === 'number' && Number.isFinite(integratedLufs)
  const hasPeak = typeof truePeakDbtp === 'number' && Number.isFinite(truePeakDbtp)
  const lufsOk = hasLufs ? Math.abs(integratedLufs - (-14.0)) <= 1.5 : null
  const peakOk = hasPeak ? truePeakDbtp <= -1.0 : null
  if (lufsOk === false) violations.push(`lufs_out_of_range:${integratedLufs}`)
  if (peakOk === false) violations.push(`true_peak_exceeded:${truePeakDbtp}`)

  const verdict = violations.length > 0 ? 'fail' : (lufsOk === null || peakOk === null ? 'incomplete' : 'pass')
  return {
    ok: verdict === 'pass',
    verdict,
    paletteCount: colors.length,
    flaggedNeon,
    lufsOk,
    peakOk,
    violations,
  }
}

/**
 * Ensure storyboards stay locked to the intended engine and pacing window
 * rather than drifting into roulette engine switching.
 */
export function auditEngineAndPacingLock({
  shots = [],
  expectedEngine = '',
  minAvgShotSec = 0.8,
  maxAvgShotSec = 6.0,
} = {}) {
  const list = Array.isArray(shots) ? shots.filter(Boolean) : []
  const violations = []
  const expected = String(expectedEngine || '').trim()
  const mismatchedEngines = []
  let totalDur = 0
  for (let i = 0; i < list.length; i++) {
    const s = list[i]
    const dur = Number(s.durationSec)
    if (Number.isFinite(dur) && dur > 0) totalDur += dur
    if (expected && s.engine && String(s.engine).trim() !== expected) {
      mismatchedEngines.push({ index: i, actual: String(s.engine).trim(), expected })
    }
  }
  if (mismatchedEngines.length > 0) {
    violations.push(`engine_lock_violation:${mismatchedEngines.length}`)
  }
  const avgShotSec = list.length > 0 && totalDur > 0 ? Number((totalDur / list.length).toFixed(3)) : null
  if (avgShotSec !== null) {
    if (avgShotSec < minAvgShotSec) violations.push(`pacing_too_fast:${avgShotSec}`)
    if (avgShotSec > maxAvgShotSec) violations.push(`pacing_too_slow:${avgShotSec}`)
  }
  const verdict = list.length === 0 ? 'incomplete' : violations.length > 0 ? 'fail' : 'pass'
  return {
    ok: verdict === 'pass',
    verdict,
    shotCount: list.length,
    avgShotSec,
    mismatchedEngines,
    violations,
  }
}

/**
 * Ensure every storyboard rewrite entry is traceable with index, from, to, and reason.
 */
export function auditStoryboardRewriteTrace({
  revisions = [],
  requireReason = true,
} = {}) {
  const rows = Array.isArray(revisions) ? revisions : []
  const untraceable = []
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    const missing = []
    if (!r || typeof r !== 'object') {
      untraceable.push({ row: i, missing: ['object'] })
      continue
    }
    if (!Number.isInteger(r.index) || r.index < 0) missing.push('index')
    if (!String(r.from || '').trim()) missing.push('from')
    if (!String(r.to || '').trim()) missing.push('to')
    if (requireReason && !String(r.reason || '').trim()) missing.push('reason')
    if (missing.length > 0) untraceable.push({ row: i, missing })
  }
  const verdict = untraceable.length > 0 ? 'fail' : 'pass'
  return {
    ok: verdict === 'pass',
    verdict,
    revisionCount: rows.length,
    untraceable,
  }
}

/**
 * Unified director compliance report combining palette/loudness discipline,
 * engine/pacing lock, and storyboard rewrite traceability.
 */
export function auditDirectorComplianceReport({
  palette = [],
  integratedLufs = null,
  truePeakDbtp = null,
  allowRainbowNeon = false,
  shots = [],
  expectedEngine = '',
  minAvgShotSec = 0.8,
  maxAvgShotSec = 6.0,
  revisions = [],
} = {}) {
  const paletteAndLoudness = judgePaletteAndLoudness({ palette, integratedLufs, truePeakDbtp, allowRainbowNeon })
  const engineAndPacing = auditEngineAndPacingLock({ shots, expectedEngine, minAvgShotSec, maxAvgShotSec })
  const rewriteTrace = auditStoryboardRewriteTrace({ revisions })
  const verdicts = [paletteAndLoudness.verdict, engineAndPacing.verdict, rewriteTrace.verdict]
  const overallVerdict = verdicts.includes('fail') ? 'fail' : verdicts.includes('incomplete') ? 'incomplete' : 'pass'
  return {
    ok: overallVerdict === 'pass',
    verdict: overallVerdict,
    paletteAndLoudness,
    engineAndPacing,
    rewriteTrace,
  }
}

/**
 * Compute shot duration distribution statistics to catch erratic or flat pacing.
 */
export function computeShotPacingStats({ shots = [] } = {}) {
  const durs = (Array.isArray(shots) ? shots : [])
    .map((s) => Number(s && s.durationSec))
    .filter((d) => Number.isFinite(d) && d > 0)
  if (durs.length === 0) {
    return { count: 0, minSec: null, maxSec: null, avgSec: null, stdDevSec: null, balanced: false }
  }
  const minSec = Math.min(...durs)
  const maxSec = Math.max(...durs)
  const avg = durs.reduce((a, b) => a + b, 0) / durs.length
  const variance = durs.reduce((acc, d) => acc + Math.pow(d - avg, 2), 0) / durs.length
  const stdDev = Math.sqrt(variance)
  return {
    count: durs.length,
    minSec: Number(minSec.toFixed(3)),
    maxSec: Number(maxSec.toFixed(3)),
    avgSec: Number(avg.toFixed(3)),
    stdDevSec: Number(stdDev.toFixed(3)),
    balanced: avg >= 0.8 && avg <= 6.0 && stdDev <= avg * 0.85,
  }
}

/**
 * Compute required gain adjustment (dB) and limiter ceiling to hit target loudness.
 */
export function normalizeLoudnessTarget({
  integratedLufs = null,
  truePeakDbtp = null,
  targetLufs = -14.0,
  maxTruePeakDbtp = -1.0,
} = {}) {
  const hasLufs = typeof integratedLufs === 'number' && Number.isFinite(integratedLufs)
  const hasPeak = typeof truePeakDbtp === 'number' && Number.isFinite(truePeakDbtp)
  if (!hasLufs || !hasPeak) {
    return { ok: false, verdict: 'incomplete', gainAdjustDb: null, limiterCeilingDbtp: maxTruePeakDbtp, needsLimiter: null }
  }
  const gainAdjustDb = Number((targetLufs - integratedLufs).toFixed(2))
  const projectedPeak = truePeakDbtp + gainAdjustDb
  const needsLimiter = projectedPeak > maxTruePeakDbtp
  return {
    ok: true,
    verdict: 'ready',
    gainAdjustDb,
    projectedPeakDbtp: Number(projectedPeak.toFixed(2)),
    limiterCeilingDbtp: maxTruePeakDbtp,
    needsLimiter,
  }
}

/**
 * Round 2 — Opt-in measurable creative quality-gate rules for AI-reference styles & transitions.
 * Preserves full backwards compatibility with all existing gates.
 */
const SINGLE_ACCENT_STYLES = new Set(['cyber-astrolabe-gothic', 'acid-gothic-editorial'])
const ANCHOR_STYLES_OR_RHYTHMS = new Set(['anchor-flow-30', 'aeAnchorMatchCut'])
const CUTOUT_READABILITY_MODES = new Set(['white-cutout-mv', 'behindSubject'])
const SHATTER_MODES = new Set(['tactile-montage-72', 'aeMosaicBlockShatter'])

export function auditCreativeContinuityAndReadability({
  styleId = null,
  rhythmId = null,
  transitionId = null,
  transitions = [],
  anchorTransitions = [],
  accentColors = [],
  multicolor = false,
  heroTextVisibleRatio = null,
  behindSubject = false,
  shotCount = null,
  strict = false,
  evidence = null,
} = {}) {
  const issues = []
  const checks = {}

  // 1. Visual anchor continuity check (pivot drift <= 8% diagonal)
  if (ANCHOR_STYLES_OR_RHYTHMS.has(rhythmId) || ANCHOR_STYLES_OR_RHYTHMS.has(transitionId) || anchorTransitions.length > 0) {
    if (anchorTransitions.length === 0) {
      checks.anchorContinuity = { ok: !strict, status: 'unmeasured', reason: 'anchorTransitions not supplied' }
      if (strict) issues.push({ code: 'UNMEASURED_ANCHOR_TRANSITIONS', message: 'strict 模式下缺少 anchorTransitions 实测数据，禁止静默放行' })
    } else {
    const drifts = anchorTransitions.map((pair, idx) => {
      const p0 = pair?.fromPivot || { x: 0.5, y: 0.5 }
      const p1 = pair?.toPivot || { x: 0.5, y: 0.5 }
      const driftPct = Math.hypot(p1.x - p0.x, p1.y - p0.y) / Math.SQRT2 * 100
      return { idx, driftPct: Number(driftPct.toFixed(2)) }
    })
    const maxDriftPct = drifts.reduce((m, d) => Math.max(m, d.driftPct), 0)
    const ok = drifts.every(d => d.driftPct <= 8.0)
    checks.anchorContinuity = { ok, maxDriftPct, limitPct: 8.0, sampled: drifts.length }
    if (!ok) {
      issues.push({
        code: 'ANCHOR_DRIFT_EXCEEDED',
        message: `锚点漂移超过 8% 对角线阈值 (max=${maxDriftPct.toFixed(2)}%)`,
      })
    }
    }
  }

  // 2. Single dominant accent hue cap for cyber-astrolabe-gothic / acid-gothic-editorial
  if (SINGLE_ACCENT_STYLES.has(styleId) && !multicolor) {
    const normalized = [...new Set((accentColors || []).map(c => String(c).trim().toLowerCase()).filter(Boolean))]
    const ok = normalized.length <= 1
    checks.singleAccentCap = { ok, uniqueAccentCount: normalized.length, accents: normalized }
    if (!ok) {
      issues.push({
        code: 'ACCENT_HUE_CAP_EXCEEDED',
        message: `${styleId} 单镜头最多锁定 1 个强调色，当前检测到 ${normalized.length} 个 (${normalized.join(', ')})`,
      })
    }
  }

  // 3. Cutout-layer readability check (>= 65% hero text unoccluded)
  if (CUTOUT_READABILITY_MODES.has(styleId) || behindSubject) {
    if (typeof heroTextVisibleRatio !== 'number') {
      checks.cutoutReadability = { ok: !strict, status: 'unmeasured', reason: 'heroTextVisibleRatio not supplied' }
      if (strict) {
        issues.push({
          code: 'UNMEASURED_HERO_READABILITY',
          message: 'strict 模式下缺少 heroTextVisibleRatio 可见度实测值，禁止静默放行',
        })
      }
    } else {
      const ok = heroTextVisibleRatio >= 0.65
      checks.cutoutReadability = { ok, status: ok ? 'pass' : 'fail', heroTextVisibleRatio, minRequired: 0.65 }
      if (!ok) {
        issues.push({
          code: 'HERO_TEXT_OVER_OCCLUDED',
          message: `主体后巨字可见度不足 (${(heroTextVisibleRatio * 100).toFixed(1)}% < 65%)`,
        })
      }
    }
  }

  // 4. High-frequency shatter/strobe cap (max 1 shatter bridge per 4 shots, no back-to-back)
  const list = Array.isArray(transitions) ? transitions : []
  const shatterIndices = list.reduce((acc, t, i) => {
    if (t === 'aeMosaicBlockShatter' || t === 'M') acc.push(i)
    return acc
  }, [])
  if (SHATTER_MODES.has(rhythmId) || SHATTER_MODES.has(transitionId) || shatterIndices.length > 0) {
    const hasConsecutive = shatterIndices.some((idx, i) => i > 0 && shatterIndices[i - 1] === idx - 1)
    const totalShots = typeof shotCount === 'number' && shotCount > 0 ? shotCount : Math.max(list.length, 4)
    const maxAllowed = Math.max(1, Math.floor(totalShots / 4))
    const ok = !hasConsecutive && shatterIndices.length <= maxAllowed
    checks.shatterFrequencyCap = { ok, shatterCount: shatterIndices.length, maxAllowed, hasConsecutive, shotCount: totalShots }
    if (hasConsecutive) {
      issues.push({
        code: 'SHATTER_CONSECUTIVE_FORBIDDEN',
        message: 'aeMosaicBlockShatter 禁止连续背靠背使用',
      })
    }
    if (shatterIndices.length > maxAllowed) {
      issues.push({
        code: 'SHATTER_RATE_EXCEEDED',
        message: `碎裂转场频率过高 (${shatterIndices.length} 次 / ${totalShots} 镜，上限 ${maxAllowed} 次)`,
      })
    }
  }

  const hasUnmeasured = Object.values(checks).some(c => c && c.status === 'unmeasured')
  return {
    ok: issues.length === 0,
    verdict: issues.length > 0 ? 'fail' : (hasUnmeasured ? 'unmeasured' : 'pass'),
    ...(evidence && typeof evidence === 'object' ? { evidence } : {}),
    checks,
    issues,
  }
}

/**
 * Round 3 — Additive opt-in quality-gate checks:
 * 1. Unresolved placeholder card blocker (`VIDEO PLACEHOLDER`, `TBD`, `INSERT CLIP`)
 * 2. Monolithic color-temperature alternation check (`cinema-trailer-95`)
 * 3. Typography negative-space floor (`noir-magenta-lyric` / `canvas-meta-editor`)
 */
const PLACEHOLDER_RE = /\b(?:VIDEO\s+PLACEHOLDER|TBD|INSERT\s+CLIP)\b/i
const NEGATIVE_SPACE_STYLES = new Set(['noir-magenta-lyric', 'canvas-meta-editor'])

function boxesOverlap(a, b, pad = 0) {
  if (!a || !b) return false
  return !(
    (a.x + a.w + pad) <= b.x ||
    (b.x + b.w + pad) <= a.x ||
    (a.y + a.h + pad) <= b.y ||
    (b.y + b.h + pad) <= a.y
  )
}

export function auditProductionReadinessAndSpacing({
  mode = 'final',
  styleId = null,
  rhythmId = null,
  texts = [],
  shotColorWorlds = [],
  heroTextBoxes = [],
  obstructionBoxes = [],
  minNegativeSpacePadPx = 12,
  fps = null,
  strict = false,
  evidence = null,
} = {}) {
  const issues = []
  const checks = {}
  const isDraftLike = mode === 'draft' || mode === 'previs'
  const failOnUnmeasured = Boolean(strict) && !isDraftLike

  // Optional fps validation (24 / 30 / 60)
  if (fps !== null && fps !== undefined) {
    const okFps = [24, 30, 60].includes(Number(fps))
    checks.fpsCadence = { ok: okFps, fps: Number(fps), allowed: [24, 30, 60] }
    if (!okFps) {
      issues.push({ code: 'UNSUPPORTED_FPS_CADENCE', message: `不支持的帧率 cadence: ${fps}（支持 24 / 30 / 60）` })
    }
  }

  // 1. Unresolved placeholder card blocker
  const listTexts = (Array.isArray(texts) ? texts : []).map(x => String(x || ''))
  const matchedPlaceholders = listTexts.filter(t => PLACEHOLDER_RE.test(t))
  const placeholderOk = isDraftLike || matchedPlaceholders.length === 0
  checks.unresolvedPlaceholders = {
    ok: placeholderOk,
    mode,
    bypassed: isDraftLike,
    foundCount: matchedPlaceholders.length,
    samples: matchedPlaceholders.slice(0, 5),
  }
  if (!placeholderOk) {
    issues.push({
      code: 'UNRESOLVED_PLACEHOLDER_CARD',
      message: `检测到未替换的占位文案 (${matchedPlaceholders.slice(0, 3).join(' | ')})，非 draft/previs 模式禁止放行`,
    })
  }

  // 2. Monolithic color-temperature alternation check (cinema-trailer-95)
  if (rhythmId === 'cinema-trailer-95' && (!Array.isArray(shotColorWorlds) || shotColorWorlds.length === 0)) {
    checks.colorTemperatureAlternation = { ok: !failOnUnmeasured, status: 'unmeasured', reason: 'shotColorWorlds not supplied' }
    if (failOnUnmeasured) {
      issues.push({ code: 'UNMEASURED_COLOR_WORLDS', message: 'strict 模式下 cinema-trailer-95 缺少 shotColorWorlds 实测数据，禁止静默放行' })
    }
  } else if (rhythmId === 'cinema-trailer-95' && Array.isArray(shotColorWorlds) && shotColorWorlds.length > 0) {
    let maxRun = 1
    let curRun = 1
    for (let i = 1; i < shotColorWorlds.length; i++) {
      const prev = shotColorWorlds[i - 1]
      const curr = shotColorWorlds[i]
      const sameGroup =
        (prev?.world && curr?.world && prev.world === curr.world) ||
        (typeof prev?.hue === 'number' && typeof curr?.hue === 'number' &&
         typeof prev?.luma === 'number' && typeof curr?.luma === 'number' &&
         Math.abs(prev.hue - curr.hue) <= 18 && Math.abs(prev.luma - curr.luma) <= 0.12)
      if (sameGroup) {
        curRun += 1
        maxRun = Math.max(maxRun, curRun)
      } else {
        curRun = 1
      }
    }
    const okAlt = maxRun < 4
    checks.colorTemperatureAlternation = { ok: okAlt, maxConsecutiveSimilar: maxRun, limit: 3 }
    if (!okAlt) {
      issues.push({
        code: 'MONOTONIC_COLOR_WORLD_RUN',
        message: `cinema-trailer-95 检测到连续 ${maxRun} 个相近色温/亮度镜头（上限 3 个，需整块色温交替）`,
      })
    }
  }

  // 3. Typography negative-space floor (noir-magenta-lyric / canvas-meta-editor)
  if (NEGATIVE_SPACE_STYLES.has(styleId) && (heroTextBoxes.length === 0 || obstructionBoxes.length === 0)) {
    checks.typographyNegativeSpace = { ok: !failOnUnmeasured, status: 'unmeasured', reason: 'heroTextBoxes or obstructionBoxes not supplied' }
    if (failOnUnmeasured) {
      issues.push({ code: 'UNMEASURED_NEGATIVE_SPACE', message: `strict 模式下 ${styleId} 缺少 heroTextBoxes/obstructionBoxes 几何框数据，禁止静默放行` })
    }
  } else if (NEGATIVE_SPACE_STYLES.has(styleId) && heroTextBoxes.length > 0 && obstructionBoxes.length > 0) {
    const collisions = []
    for (let i = 0; i < heroTextBoxes.length; i++) {
      for (let j = 0; j < obstructionBoxes.length; j++) {
        if (boxesOverlap(heroTextBoxes[i], obstructionBoxes[j], minNegativeSpacePadPx)) {
          collisions.push({ heroIndex: i, obstructionIndex: j, label: obstructionBoxes[j]?.label || 'obstruction' })
        }
      }
    }
    const okSpace = collisions.length === 0
    checks.typographyNegativeSpace = { ok: okSpace, collisionCount: collisions.length, padPx: minNegativeSpacePadPx, collisions }
    if (!okSpace) {
      issues.push({
        code: 'TYPOGRAPHY_NEGATIVE_SPACE_VIOLATION',
        message: `${styleId} 主标题与句柄/标注胶囊/狭缝边缘发生碰撞 (${collisions.length} 处)`,
      })
    }
  }

  const hasUnmeasured = Object.values(checks).some(c => c && c.status === 'unmeasured')
  return {
    ok: issues.length === 0,
    verdict: issues.length > 0 ? 'fail' : (hasUnmeasured ? 'unmeasured' : 'pass'),
    ...(evidence && typeof evidence === 'object' ? { evidence } : {}),
    checks,
    issues,
  }
}
