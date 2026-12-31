/**
 * Third-party Reference Notice
 * - Referenced mechanisms: cross-cut detail continuity checks (prop position/level, wardrobe,
 *   key-light direction/angle, background landmark) with explicit declaredIntent exemption
 *   and fixed repair-priority ranking (replace_matching_take > insert_cutaway > adjust_cut_point
 *   > reframe_crop).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing declared metadata is honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

export const REPAIR_PRIORITY = Object.freeze([
  Object.freeze({
    rank: 1,
    code: 'replace_matching_take',
    label: '换匹配take',
    note: '优先替换为道具/服装/主光/地标状态一致的同机位备选素材。',
  }),
  Object.freeze({
    rank: 2,
    code: 'insert_cutaway',
    label: '插cutaway/insert',
    note: '插入切出镜或特写镜头掩盖状态跳变，保持叙事流畅。',
  }),
  Object.freeze({
    rank: 3,
    code: 'adjust_cut_point',
    label: '改切点',
    note: '微调入出点避开穿帮瞬间或动作不一致帧。',
  }),
  Object.freeze({
    rank: 4,
    code: 'reframe_crop',
    label: '裁切重构图',
    note: '最后手段：轻微放大裁切以移出画面边缘不一致元素。',
  }),
])

const PRIORITY_RANK_MAP = Object.freeze(
  REPAIR_PRIORITY.reduce((acc, item) => {
    acc[item.code] = item.rank
    acc[item.label] = item.rank
    return acc
  }, {})
)

const DEFAULT_FIX_BY_CATEGORY = Object.freeze({
  prop: 'replace_matching_take',
  wardrobe: 'insert_cutaway',
  keyLight: 'adjust_cut_point',
  landmark: 'reframe_crop',
})

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function sanitizeDetailContinuityParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function normalizeText(raw) {
  return sanitizeDetailContinuityParam(raw ?? '', 80).toLowerCase()
}

function isCategoryExempt(category, declaredIntent) {
  if (!declaredIntent) return false
  if (declaredIntent === true) return true
  if (typeof declaredIntent === 'string') {
    const s = normalizeText(declaredIntent)
    return s === 'all' || s === 'global' || s === category.toLowerCase() || s.includes('intentional')
  }
  if (Array.isArray(declaredIntent)) {
    return declaredIntent.map((x) => normalizeText(x)).includes(category.toLowerCase())
  }
  if (isPlainObject(declaredIntent)) {
    if (declaredIntent.global === true || declaredIntent.all === true) return true
    if (declaredIntent[category] === true) return true
    if (typeof declaredIntent[category] === 'string' && declaredIntent[category].trim().length > 0) return true
  }
  return false
}

function checkKeyLight(lightA, lightB, maxAngleDeg) {
  if (lightA === undefined && lightB === undefined) return { evaluated: false }
  if (lightA === null || lightB === null || lightA === '' || lightB === '') return { evaluated: false }

  if (typeof lightA === 'number' && typeof lightB === 'number' && Number.isFinite(lightA) && Number.isFinite(lightB)) {
    let delta = Math.abs(lightB - lightA) % 360
    if (delta > 180) delta = 360 - delta
    delta = Math.round(delta * 100) / 100
    return {
      evaluated: true,
      matched: delta <= maxAngleDeg,
      rawDiff: { from: lightA, to: lightB, angleDeltaDeg: delta, maxAngleDeg },
      message: delta <= maxAngleDeg ? null : `主光方向夹角差 ${delta}° 超过阈值 ${maxAngleDeg}°。`,
    }
  }

  const labelA = normalizeText(isPlainObject(lightA) ? lightA.direction : lightA)
  const labelB = normalizeText(isPlainObject(lightB) ? lightB.direction : lightB)
  if (!labelA || !labelB) return { evaluated: false }

  const matched = labelA === labelB
  return {
    evaluated: true,
    matched,
    rawDiff: { from: labelA, to: labelB },
    message: matched ? null : `主光方向不一致（${labelA} -> ${labelB}）。`,
  }
}

export function evaluateDetailContinuity(shotA = {}, shotB = {}, opts = {}) {
  const a = isPlainObject(shotA) ? shotA : {}
  const b = isPlainObject(shotB) ? shotB : {}
  const cfg = isPlainObject(opts) ? opts : {}
  const maxKeyLightAngleDeg = Number.isFinite(Number(cfg.maxKeyLightAngleDeg)) && Number(cfg.maxKeyLightAngleDeg) > 0
    ? Number(cfg.maxKeyLightAngleDeg)
    : 25
  const maxPropLevelDelta = Number.isFinite(Number(cfg.maxPropLevelDelta)) && Number(cfg.maxPropLevelDelta) >= 0
    ? Number(cfg.maxPropLevelDelta)
    : 0.1
  const declaredIntent = cfg.declaredIntent ?? b.declaredIntent ?? null

  const checks = {}
  const findings = []
  const evaluatedCategories = []

  // 1. prop (position / level)
  const propA = a.prop
  const propB = b.prop
  if (propA !== undefined && propB !== undefined && propA !== null && propB !== null) {
    const posA = isPlainObject(propA) ? normalizeText(propA.position) : normalizeText(propA)
    const posB = isPlainObject(propB) ? normalizeText(propB.position) : normalizeText(propB)
    const lvlA = isPlainObject(propA) && propA.level !== undefined ? Number(propA.level) : null
    const lvlB = isPlainObject(propB) && propB.level !== undefined ? Number(propB.level) : null
    const hasPos = Boolean(posA && posB)
    const hasLvl = Number.isFinite(lvlA) && Number.isFinite(lvlB)

    if (hasPos || hasLvl) {
      evaluatedCategories.push('prop')
      const posMismatch = hasPos && posA !== posB
      const lvlDelta = hasLvl ? Math.round(Math.abs(lvlB - lvlA) * 100) / 100 : 0
      const lvlMismatch = hasLvl && lvlDelta > maxPropLevelDelta
      const matched = !posMismatch && !lvlMismatch
      const exempt = !matched && isCategoryExempt('prop', declaredIntent)
      const rawDiff = {
        ...(hasPos ? { positionFrom: posA, positionTo: posB } : {}),
        ...(hasLvl ? { levelFrom: lvlA, levelTo: lvlB, levelDelta: lvlDelta } : {}),
      }
      checks.prop = {
        status: matched ? 'pass' : exempt ? 'exempted' : 'warn',
        matched,
        exempted: exempt,
        rawDiff,
      }
      if (!matched) {
        findings.push({
          category: 'prop',
          severity: exempt ? 'info' : 'warn',
          exempted: exempt,
          rawDiff,
          recommendedFix: DEFAULT_FIX_BY_CATEGORY.prop,
          message: `道具${posMismatch ? '位置' : ''}${posMismatch && lvlMismatch ? '/' : ''}${lvlMismatch ? '余量' : ''}跨切不一致。`,
        })
      }
    } else {
      checks.prop = { status: 'not_evaluated', matched: null, exempted: false }
    }
  } else {
    checks.prop = { status: 'not_evaluated', matched: null, exempted: false }
  }

  // 2. wardrobe
  const wardA = normalizeText(a.wardrobe)
  const wardB = normalizeText(b.wardrobe)
  if (wardA && wardB) {
    evaluatedCategories.push('wardrobe')
    const matched = wardA === wardB
    const exempt = !matched && isCategoryExempt('wardrobe', declaredIntent)
    const rawDiff = { from: wardA, to: wardB }
    checks.wardrobe = {
      status: matched ? 'pass' : exempt ? 'exempted' : 'warn',
      matched,
      exempted: exempt,
      rawDiff,
    }
    if (!matched) {
      findings.push({
        category: 'wardrobe',
        severity: exempt ? 'info' : 'warn',
        exempted: exempt,
        rawDiff,
        recommendedFix: DEFAULT_FIX_BY_CATEGORY.wardrobe,
        message: `服装不一致（${wardA} -> ${wardB}）。`,
      })
    }
  } else {
    checks.wardrobe = { status: 'not_evaluated', matched: null, exempted: false }
  }

  // 3. keyLight
  const lightRes = checkKeyLight(a.keyLight, b.keyLight, maxKeyLightAngleDeg)
  if (lightRes.evaluated) {
    evaluatedCategories.push('keyLight')
    const exempt = !lightRes.matched && isCategoryExempt('keyLight', declaredIntent)
    checks.keyLight = {
      status: lightRes.matched ? 'pass' : exempt ? 'exempted' : 'warn',
      matched: lightRes.matched,
      exempted: exempt,
      rawDiff: lightRes.rawDiff,
    }
    if (!lightRes.matched) {
      findings.push({
        category: 'keyLight',
        severity: exempt ? 'info' : 'warn',
        exempted: exempt,
        rawDiff: lightRes.rawDiff,
        recommendedFix: DEFAULT_FIX_BY_CATEGORY.keyLight,
        message: lightRes.message,
      })
    }
  } else {
    checks.keyLight = { status: 'not_evaluated', matched: null, exempted: false }
  }

  // 4. landmark
  const lmA = normalizeText(a.landmark)
  const lmB = normalizeText(b.landmark)
  if (lmA && lmB) {
    evaluatedCategories.push('landmark')
    const matched = lmA === lmB
    const exempt = !matched && isCategoryExempt('landmark', declaredIntent)
    const rawDiff = { from: lmA, to: lmB }
    checks.landmark = {
      status: matched ? 'pass' : exempt ? 'exempted' : 'warn',
      matched,
      exempted: exempt,
      rawDiff,
    }
    if (!matched) {
      findings.push({
        category: 'landmark',
        severity: exempt ? 'info' : 'warn',
        exempted: exempt,
        rawDiff,
        recommendedFix: DEFAULT_FIX_BY_CATEGORY.landmark,
        message: `背景地标不一致（${lmA} -> ${lmB}）。`,
      })
    }
  } else {
    checks.landmark = { status: 'not_evaluated', matched: null, exempted: false }
  }

  if (evaluatedCategories.length === 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      exempted: false,
      evaluatedCategories: [],
      checks,
      findings: [],
      rankedFixes: [],
    }
  }

  const hasUnexemptedWarn = findings.some((f) => !f.exempted)
  const anyExempted = findings.some((f) => f.exempted)
  const status = hasUnexemptedWarn ? 'warn' : anyExempted ? 'exempted' : 'pass'

  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    exempted: anyExempted,
    evaluatedCategories,
    checks,
    findings,
    rankedFixes: rankContinuityFixes(findings),
  }
}

export function rankContinuityFixes(findings, opts = {}) {
  const list = Array.isArray(findings) ? findings : []
  const cfg = isPlainObject(opts) ? opts : {}
  const includeExempted = cfg.includeExempted === true

  const filtered = includeExempted ? list : list.filter((f) => isPlainObject(f) && !f.exempted)
  const enriched = filtered.map((f, idx) => {
    const category = sanitizeDetailContinuityParam(f.category ?? 'unknown', 24)
    const rawFix = sanitizeDetailContinuityParam(
      f.recommendedFix ?? DEFAULT_FIX_BY_CATEGORY[category] ?? 'reframe_crop',
      48
    )
    const meta = REPAIR_PRIORITY.find((p) => p.code === rawFix || p.label === rawFix) ?? REPAIR_PRIORITY[3]
    return {
      id: sanitizeDetailContinuityParam(f.id ?? `${category}-${idx + 1}`, 48),
      category,
      fixCode: meta.code,
      fixLabel: meta.label,
      rank: meta.rank,
      message: sanitizeDetailContinuityParam(f.message ?? meta.note, 160),
    }
  })

  return enriched.sort((a, b) => a.rank - b.rank || a.category.localeCompare(b.category))
}

export function buildDetailContinuitySnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  return {
    version: '3.0.111',
    generatedAt: '2026-12-29',
    networkUsed: false,
    repairPriority: REPAIR_PRIORITY,
    detailContinuity: evaluateDetailContinuity(cfg.shotA, cfg.shotB, cfg.opts),
  }
}
