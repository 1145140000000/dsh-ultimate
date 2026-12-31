/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public Quadric Error Metrics (QEM) mesh decimation using
 *   4x4 symmetric error quadrics stored as 10 independent floats per vertex, additive
 *   edge-collapse merging (Q_merged = Q1 + Q2), error-bound-first retention policy
 *   with <10% silhouette-collapse warning, boundary pinning, UV/normal preservation,
 *   and Hausdorff error acceptance bounds relative to bounding-box diagonal.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, and zero network calls. Heuristic bands are explicitly
 *   marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function cleanText(v, maxLen = 160) {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

export const QEM_DECIMATION_DEFAULTS = Object.freeze({
  quadricCoeffCount: 10,
  errorBoundFirst: true,
  minSafeRetentionRatio: 0.1,
  pinBoundaries: true,
  preserveUv: true,
  preserveNormals: true,
  maxHausdorffRatio: 0.005,
  hausdorffRatioBand: Object.freeze({ min: 0, max: 0.01, default: 0.005 }),
  sourceTier: 'prior',
})

export function mergeQuadrics(q1, q2) {
  if (!Array.isArray(q1) || !Array.isArray(q2)) return null
  if (q1.length !== QEM_DECIMATION_DEFAULTS.quadricCoeffCount || q2.length !== QEM_DECIMATION_DEFAULTS.quadricCoeffCount) {
    return null
  }
  const out = []
  for (let i = 0; i < QEM_DECIMATION_DEFAULTS.quadricCoeffCount; i += 1) {
    const a = toFiniteNumber(q1[i])
    const b = toFiniteNumber(q2[i])
    if (a === null || b === null) return null
    out.push(Number((a + b).toFixed(6)))
  }
  return out
}

export function sanitizeQemDecimationParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const quadricCoeffCount = toFiniteNumber(input.quadricCoeffCount)
  const retentionRatio = toFiniteNumber(input.retentionRatio)
  const hausdorffRatio = toFiniteNumber(input.hausdorffRatio)
  const maxHausdorffRatio = toFiniteNumber(input.maxHausdorffRatio)

  const errorBoundFirst =
    typeof input.errorBoundFirst === 'boolean' ? input.errorBoundFirst : null
  const pinBoundaries =
    typeof input.pinBoundaries === 'boolean' ? input.pinBoundaries : null
  const preserveUv =
    typeof input.preserveUv === 'boolean' ? input.preserveUv : null
  const preserveNormals =
    typeof input.preserveNormals === 'boolean' ? input.preserveNormals : null

  const sampleQ1 = Array.isArray(input.sampleQ1)
    ? input.sampleQ1.map(toFiniteNumber)
    : null
  const sampleQ2 = Array.isArray(input.sampleQ2)
    ? input.sampleQ2.map(toFiniteNumber)
    : null

  return {
    declaredIntent,
    quadricCoeffCount:
      quadricCoeffCount !== null ? Math.max(0, Math.round(quadricCoeffCount)) : null,
    errorBoundFirst,
    retentionRatio:
      retentionRatio !== null ? Math.max(0, Math.min(1, retentionRatio)) : null,
    pinBoundaries,
    preserveUv,
    preserveNormals,
    hausdorffRatio: hausdorffRatio !== null ? Math.max(0, hausdorffRatio) : null,
    maxHausdorffRatio:
      maxHausdorffRatio !== null ? Math.max(0, Math.min(1, maxHausdorffRatio)) : null,
    sampleQ1,
    sampleQ2,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateQemMeshDecimation(spec = {}, opts = {}) {
  const p = sanitizeQemDecimationParam(spec)
  const declaredIntent = [
    ...p.declaredIntent,
    ...(isPlainObject(opts) && Array.isArray(opts.declaredIntent)
      ? opts.declaredIntent.map((x) => cleanText(String(x), 64)).filter(Boolean)
      : []),
  ]
  const warnings = []
  const exemptions = []
  let evaluatedCount = 0

  const addWarning = (code, message, detail) => {
    if (hasExemption(declaredIntent, code)) {
      exemptions.push({ code, message, detail, exempted: true })
      return
    }
    warnings.push({ code, severity: 'warn', message, detail, exempted: false })
  }

  // 1. Quadric 4x4 symmetric coefficient count (10 floats/vertex) & merge rule
  if (p.quadricCoeffCount !== null || (p.sampleQ1 !== null && p.sampleQ2 !== null)) {
    evaluatedCount += 1
    if (
      p.quadricCoeffCount !== null &&
      p.quadricCoeffCount !== QEM_DECIMATION_DEFAULTS.quadricCoeffCount
    ) {
      addWarning(
        'QUADRIC_COEFF_COUNT_INVALID',
        `Q 4×4 对称矩阵系数数量 (${p.quadricCoeffCount}) 不等于标准 10 个独立浮点/顶点`,
        {
          quadricCoeffCount: p.quadricCoeffCount,
          expected: QEM_DECIMATION_DEFAULTS.quadricCoeffCount,
        }
      )
    }
    if (p.sampleQ1 !== null && p.sampleQ2 !== null) {
      const merged = mergeQuadrics(p.sampleQ1, p.sampleQ2)
      if (merged === null) {
        addWarning(
          'QUADRIC_MERGE_INVALID',
          '边坍缩 Q1+Q2 合并校验失败（需两个长度为 10 的有效有限数组）',
          { q1Length: p.sampleQ1.length, q2Length: p.sampleQ2.length }
        )
      }
    }
  }

  // 2. Error bound first & <10% retention silhouette collapse warning
  if (p.errorBoundFirst !== null || p.retentionRatio !== null) {
    evaluatedCount += 1
    if (p.errorBoundFirst === false) {
      addWarning(
        'RATIO_BEFORE_ERROR_BOUND',
        '减面策略未优先约束误差界，可能导致高曲率细节过度坍缩',
        { errorBoundFirst: false }
      )
    }
    if (
      p.retentionRatio !== null &&
      p.retentionRatio < QEM_DECIMATION_DEFAULTS.minSafeRetentionRatio
    ) {
      addWarning(
        'RETENTION_BELOW_SAFE_FLOOR',
        `目标保留比例 (${(p.retentionRatio * 100).toFixed(1)}%) 低于 10%，存在毁轮廓风险`,
        {
          retentionRatio: p.retentionRatio,
          minSafeRetentionRatio: QEM_DECIMATION_DEFAULTS.minSafeRetentionRatio,
        }
      )
    }
  }

  // 3. Boundary pinning
  if (p.pinBoundaries !== null) {
    evaluatedCount += 1
    if (p.pinBoundaries === false) {
      addWarning(
        'BOUNDARIES_NOT_PINNED',
        '未开启边界锁定 (pinBoundaries)，网格接缝与开边可能撕裂',
        { pinBoundaries: false }
      )
    }
  }

  // 4. UV & normal preservation
  if (p.preserveUv !== null || p.preserveNormals !== null) {
    evaluatedCount += 1
    if (p.preserveUv === false) {
      addWarning(
        'UV_NOT_PRESERVED',
        '未开启 UV 接缝保全，减面后贴图可能产生拉伸与接缝错位',
        { preserveUv: false }
      )
    }
    if (p.preserveNormals === false) {
      addWarning(
        'NORMALS_NOT_PRESERVED',
        '未开启法线/硬边保全，光照高光可能出现明显瑕疵',
        { preserveNormals: false }
      )
    }
  }

  // 5. Hausdorff error acceptance bound
  if (p.hausdorffRatio !== null) {
    evaluatedCount += 1
    const limit =
      p.maxHausdorffRatio !== null
        ? p.maxHausdorffRatio
        : QEM_DECIMATION_DEFAULTS.maxHausdorffRatio
    if (p.hausdorffRatio > limit) {
      addWarning(
        'HAUSDORFF_EXCEEDS_LIMIT',
        `Hausdorff 误差 (${(p.hausdorffRatio * 100).toFixed(3)}%) 超出包围盒对角线验收上限 (${(limit * 100).toFixed(3)}%)`,
        { hausdorffRatio: p.hausdorffRatio, maxHausdorffRatio: limit }
      )
    }
  }

  const status =
    evaluatedCount === 0
      ? 'not_evaluated'
      : warnings.length === 0
        ? 'pass'
        : 'warn'

  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: QEM_DECIMATION_DEFAULTS.sourceTier,
    evaluatedCount,
    exempted: exemptions.length > 0,
    warnings,
    exemptions,
    sanitized: p,
  }
}

export function buildQemDecimationSnapshot(spec = {}, opts = {}) {
  const validation = validateQemMeshDecimation(spec, opts)
  const mergedQuadric =
    validation.sanitized.sampleQ1 && validation.sanitized.sampleQ2
      ? mergeQuadrics(validation.sanitized.sampleQ1, validation.sanitized.sampleQ2)
      : mergeQuadrics(
          [1, 0, 0, 0, 1, 0, 0, 1, 0, 1],
          [0.5, 0.1, 0, 0, 0.5, 0, 0, 0.5, 0, 0.5]
        )
  return {
    version: '3.0.170',
    defaults: QEM_DECIMATION_DEFAULTS,
    mergedQuadric,
    validation,
  }
}
