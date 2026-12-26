/**
 * Walter Murch's Rule of Six — Editing Cut Weight Model.
 *
 * Weights reflect the classic priority table (sum = 1.00):
 *   1. Emotion  (51%) — Does the cut feel right emotionally?
 *   2. Story    (23%) — Does the cut advance the story?
 *   3. Rhythm   (10%) — Does the cut occur at a rhythmically right moment?
 *   4. Eye-trace (7%) — Does it respect the audience's focus location?
 *   5. 2D Plane  (5%) — Does it respect 180-degree / screen-plane grammar?
 *   6. 3D Space  (4%) — Does it respect physical 3D continuity?
 *
 * All scores accept 0..10 (or normalized 0..1 when `scale: 'unit'`).
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d)

export const RULE_OF_SIX_WEIGHTS = Object.freeze({
  emotion: 0.51,
  story: 0.23,
  rhythm: 0.10,
  eyeTrace: 0.07,
  plane2d: 0.05,
  space3d: 0.04,
})

export const RULE_OF_SIX_CATALOG = Object.freeze([
  Object.freeze({ id: 'emotion', rank: 1, nameZh: '情绪', nameEn: 'Emotion', weight: 0.51, pct: 51, question: '这一刀的情绪落点是否真实、准确？' }),
  Object.freeze({ id: 'story', rank: 2, nameZh: '故事', nameEn: 'Story', weight: 0.23, pct: 23, question: '这一刀是否推进了信息或叙事？' }),
  Object.freeze({ id: 'rhythm', rank: 3, nameZh: '节奏', nameEn: 'Rhythm', weight: 0.10, pct: 10, question: '切点是否落在自然的呼吸或节拍上？' }),
  Object.freeze({ id: 'eyeTrace', rank: 4, nameZh: '视线追踪', nameEn: 'Eye-trace', weight: 0.07, pct: 7, question: '上一镜视线焦点与下一镜主体是否衔接？' }),
  Object.freeze({ id: 'plane2d', rank: 5, nameZh: '二维平面连续性', nameEn: '2D Plane of Screen', weight: 0.05, pct: 5, question: '是否遵守轴线与画面方向连续？' }),
  Object.freeze({ id: 'space3d', rank: 6, nameZh: '三维空间连续性', nameEn: '3D Space of Action', weight: 0.04, pct: 4, question: '物理空间位置关系是否自洽？' }),
])

/**
 * Score a single editing cut against the Rule of Six.
 * Input scores default to 0..10 (set `scale: 'unit'` for 0..1 inputs).
 */
function detectScoreScale(scores = {}, explicitScale) {
  if (explicitScale === 'unit' || explicitScale === 'ten' || explicitScale === 'hundred') return explicitScale
  const vals = RULE_OF_SIX_CATALOG.map(item => num(scores?.[item.id], NaN)).filter(Number.isFinite)
  if (vals.some(v => v > 10)) return 'hundred'
  return 'ten'
}

export function scoreEditingCut(scores = {}, { scale, threshold = 60, id = null, atSec = null } = {}) {
  const resolvedScale = detectScoreScale(scores, scale)
  const maxInput = resolvedScale === 'unit' ? 1 : (resolvedScale === 'hundred' ? 100 : 10)
  const normalized = {}
  const rawDistribution = {}
  const weightedContribution = {}
  const clampedInputs = []
  const warnings = []
  let total01 = 0
  for (const item of RULE_OF_SIX_CATALOG) {
    const rawInput = num(scores?.[item.id], 0)
    rawDistribution[item.id] = rawInput
    const clampedInput = clamp(rawInput, 0, maxInput)
    if (clampedInput !== rawInput) {
      clampedInputs.push({ dimension: item.id, input: rawInput, clamped: clampedInput })
      warnings.push(`input-clamped:${item.id}`)
    }
    const raw = clampedInput / maxInput
    normalized[item.id] = Number((raw * 100).toFixed(2))
    const contrib = raw * item.weight * 100
    weightedContribution[item.id] = Number(contrib.toFixed(2))
    total01 += raw * item.weight
  }
  const weightedScore = Number((total01 * 100).toFixed(2))
  if (normalized.emotion < 40 && normalized.rhythm >= 70) {
    warnings.push('rhythm-without-emotion')
  }
  if (normalized.emotion < 40 && normalized.story < 40) {
    warnings.push('weak-emotion-and-story')
  }
  if (normalized.eyeTrace < 30) {
    warnings.push('abrupt-eye-trace-jump')
  }
  const verdict = weightedScore >= num(threshold, 60)
    ? 'keep'
    : (weightedScore >= 40 ? 'revise' : 'drop')

  return {
    ...(id !== null ? { id } : {}),
    ...(atSec !== null ? { atSec: num(atSec, 0) } : {}),
    weightedScore,
    verdict,
    basis: 'weighted-heuristic',
    rawDistribution,
    scores: normalized,
    contributions: weightedContribution,
    clampedInputs,
    warnings,
  }
}

/** Rank candidate cuts deterministically descending by weightedScore. */
export function rankCutCandidates(candidates = [], options = {}) {
  if (!Array.isArray(candidates)) return []
  return candidates
    .map((cand, idx) => scoreEditingCut(cand?.scores || cand, {
      ...options,
      id: cand?.id ?? `cut-${idx + 1}`,
      atSec: cand?.atSec ?? null,
    }))
    .sort((a, b) => b.weightedScore - a.weightedScore || (a.atSec ?? 0) - (b.atSec ?? 0))
}

/** Audit a cut list and return summary metrics + weak cuts. */
export function auditCutList(cuts = [], { threshold = 60, minAverageScore = 65, scale } = {}) {
  const evaluated = Array.isArray(cuts)
    ? cuts.map((cut, idx) => scoreEditingCut(cut?.scores || cut, { scale: cut?.scale ?? scale, threshold, id: cut?.id ?? `cut-${idx + 1}`, atSec: cut?.atSec ?? null }))
    : []
  if (evaluated.length === 0) {
    return { ok: false, count: 0, averageScore: 0, weakCuts: [], warnings: ['empty-cut-list'], cuts: [] }
  }
  const sum = evaluated.reduce((acc, c) => acc + c.weightedScore, 0)
  const averageScore = Number((sum / evaluated.length).toFixed(2))
  const weakCuts = evaluated.filter(c => c.verdict !== 'keep')
  const warnings = []
  const rawDistribution = evaluated.map(c => c.rawDistribution)
  if (averageScore < num(minAverageScore, 65)) warnings.push('average-below-target')
  if (evaluated.some(c => c.warnings.includes('rhythm-without-emotion'))) warnings.push('contains-rhythm-only-cuts')
  if (evaluated.some(c => c.clampedInputs?.length > 0)) warnings.push('contains-clamped-inputs')
  return {
    ok: weakCuts.length === 0 && averageScore >= num(minAverageScore, 65),
    count: evaluated.length,
    averageScore,
    weakCount: weakCuts.length,
    weakCuts,
    rawDistribution,
    warnings,
    cuts: evaluated,
  }
}
