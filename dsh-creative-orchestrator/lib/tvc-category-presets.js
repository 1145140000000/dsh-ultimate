/**
 * Third-party Reference Notice
 * - Referenced mechanisms: commercial TVC category-preset workflows (MIT-inspired conceptual
 *   structure for shot-sequence templates, lighting/color tendencies, pacing bands, copy arc,
 *   compliance guardrails, 9-stage pipeline checklist, and brand-exposure timing metrics).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (zero copied preset
 *   text/assets, zero network calls). Heuristic ranges are explicitly marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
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

export function sanitizeTvcPresetParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

const DEFAULT_SHOT_SEQUENCE = Object.freeze([
  'hero_shot',
  'texture_closeup',
  'usage_scene',
  'comparison_demo',
  'endcard_freeze',
])

const DEFAULT_COPY_STRUCTURE = Object.freeze([
  'pain_point',
  'selling_point',
  'evidence',
  'cta',
])

export const TVC_CATEGORY_PRESETS = Object.freeze({
  beauty: Object.freeze({
    id: 'beauty',
    label: '美妆个护',
    sourceTier: 'prior',
    shotSequence: DEFAULT_SHOT_SEQUENCE,
    lightingColor: Object.freeze({ key: 'soft_diffused', palette: 'clean_pastel_warm' }),
    pacingBandSec: Object.freeze({ minShotSec: 0.8, maxShotSec: 2.2, targetDurationSec: 15 }),
    copyStructure: DEFAULT_COPY_STRUCTURE,
    complianceRedlines: Object.freeze([
      'efficacy_claim_requires_evidence',
      'comparative_ad_restriction',
      'price_or_gift_disclosure',
    ]),
  }),
  food_beverage: Object.freeze({
    id: 'food_beverage',
    label: '食品饮料',
    sourceTier: 'prior',
    shotSequence: DEFAULT_SHOT_SEQUENCE,
    lightingColor: Object.freeze({ key: 'backlight_crisp', palette: 'saturated_appetizing' }),
    pacingBandSec: Object.freeze({ minShotSec: 0.6, maxShotSec: 1.8, targetDurationSec: 15 }),
    copyStructure: DEFAULT_COPY_STRUCTURE,
    complianceRedlines: Object.freeze([
      'efficacy_claim_requires_evidence',
      'comparative_ad_restriction',
      'price_or_gift_disclosure',
    ]),
  }),
  electronics: Object.freeze({
    id: 'electronics',
    label: '3C 数码',
    sourceTier: 'prior',
    shotSequence: DEFAULT_SHOT_SEQUENCE,
    lightingColor: Object.freeze({ key: 'rim_precision', palette: 'neutral_cool_contrast' }),
    pacingBandSec: Object.freeze({ minShotSec: 0.7, maxShotSec: 2.0, targetDurationSec: 30 }),
    copyStructure: DEFAULT_COPY_STRUCTURE,
    complianceRedlines: Object.freeze([
      'efficacy_claim_requires_evidence',
      'comparative_ad_restriction',
      'price_or_gift_disclosure',
    ]),
  }),
  home_appliance: Object.freeze({
    id: 'home_appliance',
    label: '家居家电',
    sourceTier: 'prior',
    shotSequence: DEFAULT_SHOT_SEQUENCE,
    lightingColor: Object.freeze({ key: 'natural_window', palette: 'warm_minimal_neutral' }),
    pacingBandSec: Object.freeze({ minShotSec: 1.0, maxShotSec: 2.8, targetDurationSec: 30 }),
    copyStructure: DEFAULT_COPY_STRUCTURE,
    complianceRedlines: Object.freeze([
      'efficacy_claim_requires_evidence',
      'comparative_ad_restriction',
      'price_or_gift_disclosure',
    ]),
  }),
  apparel: Object.freeze({
    id: 'apparel',
    label: '服饰鞋包',
    sourceTier: 'prior',
    shotSequence: DEFAULT_SHOT_SEQUENCE,
    lightingColor: Object.freeze({ key: 'directional_editorial', palette: 'balanced_editorial' }),
    pacingBandSec: Object.freeze({ minShotSec: 0.8, maxShotSec: 2.4, targetDurationSec: 15 }),
    copyStructure: DEFAULT_COPY_STRUCTURE,
    complianceRedlines: Object.freeze([
      'efficacy_claim_requires_evidence',
      'comparative_ad_restriction',
      'price_or_gift_disclosure',
    ]),
  }),
  automotive: Object.freeze({
    id: 'automotive',
    label: '汽车出行',
    sourceTier: 'prior',
    shotSequence: DEFAULT_SHOT_SEQUENCE,
    lightingColor: Object.freeze({ key: 'sculpted_low_key', palette: 'metallic_high_contrast' }),
    pacingBandSec: Object.freeze({ minShotSec: 0.9, maxShotSec: 2.6, targetDurationSec: 30 }),
    copyStructure: DEFAULT_COPY_STRUCTURE,
    complianceRedlines: Object.freeze([
      'efficacy_claim_requires_evidence',
      'comparative_ad_restriction',
      'price_or_gift_disclosure',
    ]),
  }),
})

export const TVC_PIPELINE_STAGES = Object.freeze([
  Object.freeze({ id: 'brief_lock', order: 1, label: 'brief 锁定', requiredItems: Object.freeze(['goal', 'audience', 'deliverable_specs']) }),
  Object.freeze({ id: 'script_storyboard', order: 2, label: '脚本分镜', requiredItems: Object.freeze(['shot_list', 'copy_arc']) }),
  Object.freeze({ id: 'asset_generation', order: 3, label: '素材/生成', requiredItems: Object.freeze(['asset_manifest', 'license_check']) }),
  Object.freeze({ id: 'edit_rhythm', order: 4, label: '剪辑节奏', requiredItems: Object.freeze(['timeline_cut', 'pacing_band']) }),
  Object.freeze({ id: 'audio', order: 5, label: '声音', requiredItems: Object.freeze(['vo_mix', 'loudness_check']) }),
  Object.freeze({ id: 'subtitle_safezone', order: 6, label: '字幕安全区', requiredItems: Object.freeze(['caption_timing', 'safezone_check']) }),
  Object.freeze({ id: 'brand_exposure', order: 7, label: '品牌露出时长', requiredItems: Object.freeze(['first_appearance', 'endcard_hold']) }),
  Object.freeze({ id: 'compliance_review', order: 8, label: '合规审', requiredItems: Object.freeze(['claim_evidence', 'price_gift_disclosure']) }),
  Object.freeze({ id: 'multi_spec_export', order: 9, label: '多规格导出', requiredItems: Object.freeze(['aspect_variants', 'final_qc']) }),
])

export const TVC_BRAND_EXPOSURE_PRIORS = Object.freeze({
  sourceTier: 'prior',
  maxFirstAppearanceSec: 5.0,
  minExposureRatio: 0.12,
  maxExposureRatio: 0.65,
  minEndCardHoldSec: 1.5,
})

export function evaluateTvcCategoryMix(spec = {}, opts = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const validKeys = Object.keys(TVC_CATEGORY_PRESETS)

  const primaryList = Array.isArray(s.primaryCategories)
    ? s.primaryCategories.map((x) => sanitizeTvcPresetParam(x, 40).toLowerCase()).filter(Boolean)
    : sanitizeTvcPresetParam(s.primaryCategory ?? '', 40)
      ? [sanitizeTvcPresetParam(s.primaryCategory, 40).toLowerCase()]
      : []

  if (primaryList.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'missing_primary_category',
      sourceTier: 'prior',
      primaryCategory: null,
      primaryCount: 0,
      crossCategoryElements: [],
      mixCount: 0,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const uniquePrimary = [...new Set(primaryList)]
  const warnings = []
  if (uniquePrimary.length > 1) {
    warnings.push({
      type: 'multiple_primary_categories',
      primaryCategories: uniquePrimary,
      message: '检测到多个主品类，建议锁定唯一主品类以保持 TVC 视觉与节奏统一',
    })
  }

  const primaryCategory = uniquePrimary[0]
  const unknownPrimary = uniquePrimary.filter((k) => !validKeys.includes(k))
  if (unknownPrimary.length > 0) {
    warnings.push({ type: 'unknown_primary_category', unknownPrimary })
  }

  const rawElements = Array.isArray(s.elements) ? s.elements.filter(isPlainObject) : []
  const crossCategoryElements = []
  for (const el of rawElements) {
    const cat = sanitizeTvcPresetParam(el.category ?? '', 40).toLowerCase()
    const name = sanitizeTvcPresetParam(el.name ?? el.id ?? 'element', 64)
    if (cat && cat !== primaryCategory && validKeys.includes(cat)) {
      crossCategoryElements.push({ name, category: cat })
    }
  }
  const mixCount = crossCategoryElements.length
  if (mixCount > 0) {
    warnings.push({
      type: 'cross_category_mix_detected',
      mixCount,
      crossCategoryElements,
    })
  }

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    primaryCategory,
    primaryPreset: TVC_CATEGORY_PRESETS[primaryCategory] || null,
    primaryCount: uniquePrimary.length,
    crossCategoryElements,
    mixCount,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateTvcChecklist(stageStates = {}, opts = {}) {
  const states = isPlainObject(stageStates) ? stageStates : {}
  const keys = Object.keys(states)
  if (keys.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'missing_stage_states',
      sourceTier: 'prior',
      stageCount: TVC_PIPELINE_STAGES.length,
      passedCount: 0,
      completionRatio: 0,
      stages: [],
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const stages = []
  const warnings = []
  let passedCount = 0

  for (const def of TVC_PIPELINE_STAGES) {
    const raw = isPlainObject(states[def.id]) ? states[def.id] : null
    if (!raw) {
      stages.push({
        id: def.id,
        order: def.order,
        label: def.label,
        status: 'not_evaluated',
        stagePassed: false,
        requiredItems: [...def.requiredItems],
        missingItems: [...def.requiredItems],
        evidencePresent: false,
      })
      warnings.push({ type: 'stage_not_evaluated', stageId: def.id })
      continue
    }

    const completedSet = new Set(
      (Array.isArray(raw.completedItems) ? raw.completedItems : [])
        .map((x) => sanitizeTvcPresetParam(x, 64))
        .filter(Boolean)
    )
    const missingItems = def.requiredItems.filter((item) => !completedSet.has(item))
    const evidenceText = sanitizeTvcPresetParam(raw.evidence ?? '', 160)
    const evidencePresent = Boolean(evidenceText) || raw.evidenceProvided === true
    const explicitPass = typeof raw.passed === 'boolean' ? raw.passed : missingItems.length === 0
    const isCompliance = def.id === 'compliance_review'

    // Never pretend a stage passed if required items are missing or compliance lacks evidence
    const stagePassed =
      explicitPass &&
      missingItems.length === 0 &&
      (!isCompliance || evidencePresent)

    if (missingItems.length > 0) {
      warnings.push({ type: 'stage_missing_required_items', stageId: def.id, missingItems })
    }
    if (isCompliance && !evidencePresent) {
      warnings.push({
        type: 'compliance_missing_evidence',
        stageId: def.id,
        message: '合规审缺少证据留痕，不计入通过',
      })
    }
    if (stagePassed) passedCount++

    stages.push({
      id: def.id,
      order: def.order,
      label: def.label,
      status: stagePassed ? 'ok' : 'warning',
      stagePassed,
      requiredItems: [...def.requiredItems],
      missingItems,
      evidencePresent,
    })
  }

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    stageCount: TVC_PIPELINE_STAGES.length,
    passedCount,
    completionRatio: round3(passedCount / TVC_PIPELINE_STAGES.length),
    stages,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateBrandExposure(exposureSpec = {}, opts = {}) {
  const spec = isPlainObject(exposureSpec) ? exposureSpec : {}
  const cfg = isPlainObject(opts) ? opts : {}
  const priors = TVC_BRAND_EXPOSURE_PRIORS

  const durationSec = toFiniteNumber(spec.durationSec)
  const firstAppearanceSec = toFiniteNumber(spec.firstAppearanceSec)
  const totalExposureSec = toFiniteNumber(spec.totalExposureSec)
  const endCardHoldSec = toFiniteNumber(spec.endCardHoldSec)
  const declaredIntent = sanitizeTvcPresetParam(spec.declaredIntent ?? '', 120) || null

  if (durationSec === null || durationSec <= 0 || (firstAppearanceSec === null && totalExposureSec === null && endCardHoldSec === null)) {
    return {
      status: 'not_evaluated',
      reason: durationSec === null || durationSec <= 0 ? 'missing_duration_sec' : 'missing_brand_exposure_metrics',
      sourceTier: 'prior',
      firstAppearanceSec,
      exposureRatio: null,
      endCardHoldSec,
      declaredIntent,
      exemptionApplied: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const maxFirst = toFiniteNumber(cfg.maxFirstAppearanceSec) ?? priors.maxFirstAppearanceSec
  const minRatio = toFiniteNumber(cfg.minExposureRatio) ?? priors.minExposureRatio
  const maxRatio = toFiniteNumber(cfg.maxExposureRatio) ?? priors.maxExposureRatio
  const minHold = toFiniteNumber(cfg.minEndCardHoldSec) ?? priors.minEndCardHoldSec

  const exposureRatio = totalExposureSec !== null ? round3(totalExposureSec / durationSec) : null
  const warnings = []

  if (firstAppearanceSec !== null && firstAppearanceSec > maxFirst) {
    warnings.push({ type: 'brand_first_appearance_late', firstAppearanceSec, maxFirstAppearanceSec: maxFirst })
  }
  if (exposureRatio !== null && exposureRatio < minRatio) {
    warnings.push({ type: 'brand_exposure_ratio_low', exposureRatio, minExposureRatio: minRatio })
  }
  if (exposureRatio !== null && exposureRatio > maxRatio) {
    warnings.push({ type: 'brand_exposure_ratio_high', exposureRatio, maxExposureRatio: maxRatio })
  }
  if (endCardHoldSec !== null && endCardHoldSec < minHold) {
    warnings.push({ type: 'brand_endcard_hold_short', endCardHoldSec, minEndCardHoldSec: minHold })
  }

  const exempted = Boolean(declaredIntent) && warnings.length > 0

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    durationSec: round2(durationSec),
    firstAppearanceSec,
    totalExposureSec,
    exposureRatio,
    endCardHoldSec,
    declaredIntent,
    exemptionApplied: exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildTvcPresetSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const categoryMix = evaluateTvcCategoryMix(spec.categorySpec ?? spec.categoryMix ?? {}, opts.categoryMix ?? opts)
  const checklist = evaluateTvcChecklist(spec.stageStates ?? spec.checklist ?? {}, opts.checklist ?? opts)
  const brandExposure = evaluateBrandExposure(spec.exposureSpec ?? spec.brandExposure ?? {}, opts.brandExposure ?? opts)

  return {
    version: '3.0.125',
    module: 'tvc-category-presets',
    sourceTier: 'prior',
    categoryCount: Object.keys(TVC_CATEGORY_PRESETS).length,
    stageCount: TVC_PIPELINE_STAGES.length,
    advisoryOnly: true,
    hardBlock: false,
    evaluation: {
      categoryMix,
      checklist,
      brandExposure,
    },
  }
}
