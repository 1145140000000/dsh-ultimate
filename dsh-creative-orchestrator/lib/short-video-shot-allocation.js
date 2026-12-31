/**
 * Third-party Reference Notice
 * - Referenced mechanisms: generic 4-type short-video shot allocation workflow (live_host /
 *   live_broll / ai_generated / code_motion ratio bands, 6 format presets, shot-function
 *   preferences [hook/explain/proof/emotion/cta], max consecutive same-type cap, cost-time bands,
 *   visual consistency constraints, disclosure/licensing risk flags, transition check at type
 *   switches, and reallocation advisor).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, and zero network calls. Heuristic bands are explicitly
 *   marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function clamp(num, min, max) {
  return Math.min(max, Math.max(min, num))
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

function freezeList(items) {
  return Object.freeze(items.map((x) => Object.freeze(x)))
}

const VALID_TYPE_IDS = Object.freeze(['live_host', 'live_broll', 'ai_generated', 'code_motion'])
const VALID_FORMATS = Object.freeze([
  'talking_head',
  'product_seeding',
  'short_drama',
  'knowledge_explainer',
  'brand_mood',
  'data_briefing',
])

export const SHOT_ALLOCATION_TYPES = Object.freeze([
  Object.freeze({
    id: 'live_host',
    name: '真人出镜',
    strength: '信任/口播/演示，成本高但转化强',
    cautions: freezeList(['需真人档期与肖像授权', '重拍成本高']),
    requiresConsent: true,
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'live_broll',
    name: '实拍素材',
    strength: '产品/场景/过程真实感',
    cautions: freezeList(['需核实素材版权与商用授权', '注意色调统一']),
    requiresLicense: true,
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'ai_generated',
    name: 'AI 生成画面',
    strength: '概念/氛围/不可能镜头，注意一致性与标识',
    cautions: freezeList(['避免全 AI 塑料感', '必须标注 AI 生成标识', '设置重抽上限控成本']),
    requiresAiLabel: true,
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'code_motion',
    name: '代码动效',
    strength: '数据图表/文字动画/流程演示，精确可控',
    cautions: freezeList(['注意节奏与信息密度', '可模板化复用降低成本']),
    requiresReuseCheck: true,
    sourceTier: 'prior',
  }),
])

export const SHOT_ALLOCATION_PRESETS = Object.freeze([
  Object.freeze({
    id: 'talking_head',
    name: '口播讲解',
    format: 'talking_head',
    dominantType: 'live_host',
    ratioBands: Object.freeze({
      live_host: Object.freeze([0.45, 0.70]),
      live_broll: Object.freeze([0.10, 0.25]),
      ai_generated: Object.freeze([0.0, 0.15]),
      code_motion: Object.freeze([0.10, 0.30]),
    }),
    functionPreferences: Object.freeze({
      hook: freezeList(['live_host', 'code_motion']),
      explain: freezeList(['live_host', 'code_motion']),
      proof: freezeList(['live_broll', 'code_motion']),
      emotion: freezeList(['live_host', 'live_broll']),
      cta: freezeList(['live_host', 'code_motion']),
    }),
    maxConsecutiveSameType: 3,
    costTimeBand: Object.freeze({ hostBookingDays: 1, aiRerollMax: 3, codeReuseTarget: 0.6 }),
    consistencyConstraints: Object.freeze({ palette: 'locked', font: 'locked', aspect: '9:16', fps: 30 }),
    riskFlags: freezeList(['portrait_consent', 'broll_license', 'ai_generated_label']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'product_seeding',
    name: '产品种草',
    format: 'product_seeding',
    dominantType: 'live_broll',
    ratioBands: Object.freeze({
      live_host: Object.freeze([0.15, 0.35]),
      live_broll: Object.freeze([0.40, 0.65]),
      ai_generated: Object.freeze([0.0, 0.20]),
      code_motion: Object.freeze([0.05, 0.20]),
    }),
    functionPreferences: Object.freeze({
      hook: freezeList(['live_broll', 'live_host']),
      explain: freezeList(['live_broll', 'code_motion']),
      proof: freezeList(['live_broll']),
      emotion: freezeList(['live_broll', 'ai_generated']),
      cta: freezeList(['live_host', 'code_motion']),
    }),
    maxConsecutiveSameType: 3,
    costTimeBand: Object.freeze({ hostBookingDays: 1, aiRerollMax: 4, codeReuseTarget: 0.4 }),
    consistencyConstraints: Object.freeze({ palette: 'locked', font: 'locked', aspect: '9:16', fps: 30 }),
    riskFlags: freezeList(['broll_license', 'portrait_consent', 'ai_generated_label']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'short_drama',
    name: '剧情短剧',
    format: 'short_drama',
    dominantType: 'live_host',
    ratioBands: Object.freeze({
      live_host: Object.freeze([0.35, 0.65]),
      live_broll: Object.freeze([0.15, 0.35]),
      ai_generated: Object.freeze([0.10, 0.30]),
      code_motion: Object.freeze([0.0, 0.15]),
    }),
    functionPreferences: Object.freeze({
      hook: freezeList(['live_host', 'ai_generated', 'live_broll']),
      explain: freezeList(['live_host', 'live_broll']),
      proof: freezeList(['live_broll']),
      emotion: freezeList(['live_host', 'ai_generated']),
      cta: freezeList(['live_host', 'code_motion']),
    }),
    maxConsecutiveSameType: 4,
    costTimeBand: Object.freeze({ hostBookingDays: 2, aiRerollMax: 5, codeReuseTarget: 0.25 }),
    consistencyConstraints: Object.freeze({ palette: 'locked', font: 'locked', aspect: '9:16', fps: 24 }),
    riskFlags: freezeList(['portrait_consent', 'ai_generated_label', 'broll_license']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'knowledge_explainer',
    name: '知识科普',
    format: 'knowledge_explainer',
    dominantType: 'code_motion',
    ratioBands: Object.freeze({
      live_host: Object.freeze([0.15, 0.35]),
      live_broll: Object.freeze([0.10, 0.25]),
      ai_generated: Object.freeze([0.10, 0.30]),
      code_motion: Object.freeze([0.30, 0.55]),
    }),
    functionPreferences: Object.freeze({
      hook: freezeList(['code_motion', 'ai_generated', 'live_host']),
      explain: freezeList(['code_motion', 'ai_generated']),
      proof: freezeList(['code_motion', 'live_broll']),
      emotion: freezeList(['ai_generated', 'live_broll']),
      cta: freezeList(['live_host', 'code_motion']),
    }),
    maxConsecutiveSameType: 3,
    costTimeBand: Object.freeze({ hostBookingDays: 1, aiRerollMax: 4, codeReuseTarget: 0.7 }),
    consistencyConstraints: Object.freeze({ palette: 'locked', font: 'locked', aspect: '16:9', fps: 30 }),
    riskFlags: freezeList(['ai_generated_label', 'broll_license', 'portrait_consent']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'brand_mood',
    name: '品牌氛围',
    format: 'brand_mood',
    dominantType: 'ai_generated',
    ratioBands: Object.freeze({
      live_host: Object.freeze([0.0, 0.20]),
      live_broll: Object.freeze([0.25, 0.50]),
      ai_generated: Object.freeze([0.25, 0.50]),
      code_motion: Object.freeze([0.05, 0.25]),
    }),
    functionPreferences: Object.freeze({
      hook: freezeList(['ai_generated', 'live_broll']),
      explain: freezeList(['live_broll', 'code_motion']),
      proof: freezeList(['live_broll']),
      emotion: freezeList(['ai_generated', 'live_broll']),
      cta: freezeList(['code_motion', 'live_broll']),
    }),
    maxConsecutiveSameType: 3,
    costTimeBand: Object.freeze({ hostBookingDays: 1, aiRerollMax: 6, codeReuseTarget: 0.45 }),
    consistencyConstraints: Object.freeze({ palette: 'locked', font: 'locked', aspect: '16:9', fps: 24 }),
    riskFlags: freezeList(['ai_generated_label', 'broll_license']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'data_briefing',
    name: '数据解读',
    format: 'data_briefing',
    dominantType: 'code_motion',
    ratioBands: Object.freeze({
      live_host: Object.freeze([0.10, 0.25]),
      live_broll: Object.freeze([0.05, 0.20]),
      ai_generated: Object.freeze([0.0, 0.15]),
      code_motion: Object.freeze([0.50, 0.80]),
    }),
    functionPreferences: Object.freeze({
      hook: freezeList(['code_motion', 'live_host']),
      explain: freezeList(['code_motion']),
      proof: freezeList(['code_motion', 'live_broll']),
      emotion: freezeList(['live_host', 'live_broll']),
      cta: freezeList(['code_motion', 'live_host']),
    }),
    maxConsecutiveSameType: 4,
    costTimeBand: Object.freeze({ hostBookingDays: 0.5, aiRerollMax: 2, codeReuseTarget: 0.8 }),
    consistencyConstraints: Object.freeze({ palette: 'locked', font: 'locked', aspect: '16:9', fps: 30 }),
    riskFlags: freezeList(['broll_license', 'portrait_consent', 'ai_generated_label']),
    sourceTier: 'prior',
  }),
])

export function sanitizeShotAllocationParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const formatRaw = cleanText(input.format || input.presetId || '', 40)
  const format = VALID_FORMATS.includes(formatRaw) ? formatRaw : ''
  const dominantRaw = cleanText(input.dominantType || '', 32)
  const dominantType = VALID_TYPE_IDS.includes(dominantRaw) ? dominantRaw : ''

  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  let ratios = null
  if (isPlainObject(input.ratios)) {
    ratios = {}
    for (const k of VALID_TYPE_IDS) {
      const n = toFiniteNumber(input.ratios[k])
      if (n !== null) ratios[k] = clamp(n, 0, 1)
    }
    if (Object.keys(ratios).length === 0) ratios = null
  }

  let shots = null
  if (Array.isArray(input.shots)) {
    shots = input.shots
      .filter((s) => isPlainObject(s))
      .map((s, idx) => {
        const typeRaw = cleanText(s.type || '', 32)
        return {
          index: typeof s.index === 'number' ? s.index : idx,
          type: VALID_TYPE_IDS.includes(typeRaw) ? typeRaw : '',
          fn: cleanText(s.fn || s.function || '', 24),
          transition: cleanText(s.transition || '', 40),
        }
      })
  }

  const aiGeneratedLabel = typeof input.aiGeneratedLabel === 'boolean' ? input.aiGeneratedLabel : null
  const brollLicensed = typeof input.brollLicensed === 'boolean' ? input.brollLicensed : null
  const portraitConsent = typeof input.portraitConsent === 'boolean' ? input.portraitConsent : null

  return {
    format,
    dominantType,
    declaredIntent,
    ratios,
    shots,
    aiGeneratedLabel,
    brollLicensed,
    portraitConsent,
  }
}

export function lookupShotAllocationPreset(idOrName) {
  const key = cleanText(String(idOrName || ''), 80).toLowerCase()
  if (!key) return null
  return (
    SHOT_ALLOCATION_PRESETS.find(
      (p) => p.id.toLowerCase() === key || p.name.toLowerCase() === key || p.format.toLowerCase() === key
    ) || null
  )
}

export function filterShotAllocationPresets(criteria = {}) {
  const c = isPlainObject(criteria) ? criteria : {}
  const format = cleanText(c.format || '', 40).toLowerCase()
  const dominantType = cleanText(c.dominantType || '', 32).toLowerCase()
  return SHOT_ALLOCATION_PRESETS.filter((p) => {
    if (format && p.format.toLowerCase() !== format) return false
    if (dominantType && p.dominantType.toLowerCase() !== dominantType) return false
    return true
  })
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateShotAllocation(raw = {}) {
  const p = sanitizeShotAllocationParam(raw)
  const preset = lookupShotAllocationPreset(p.format || 'talking_head') || SHOT_ALLOCATION_PRESETS[0]
  const warnings = []
  const exemptions = []
  let evaluatedCount = 0

  const addWarning = (code, message, detail) => {
    if (hasExemption(p.declaredIntent, code)) {
      exemptions.push({ code, message, detail, exempted: true })
      return
    }
    warnings.push({ code, severity: 'warn', message, detail, exempted: false })
  }

  // Ratios check
  if (p.ratios) {
    evaluatedCount += 1
    for (const typeId of VALID_TYPE_IDS) {
      if (p.ratios[typeId] === undefined) continue
      const [minR, maxR] = preset.ratioBands[typeId]
      const val = p.ratios[typeId]
      if (val < minR || val > maxR) {
        addWarning(
          'RATIO_OUT_OF_BAND',
          `${typeId} 占比 (${val}) 超出 ${preset.name} 建议带 [${minR}, ${maxR}]`,
          { type: typeId, value: val, band: [minR, maxR] }
        )
      }
    }
  }

  // Shot-level checks
  if (p.shots && p.shots.length > 0) {
    evaluatedCount += 1
    const untagged = p.shots.filter((s) => !s.type)
    if (untagged.length > 0) {
      addWarning(
        'INCOMPLETE_SHOT_TAGS',
        `存在 ${untagged.length} 个镜头缺少画面类别标注`,
        { count: untagged.length }
      )
    }

    const hookShot = p.shots.find((s) => s.fn === 'hook') || p.shots[0]
    if (hookShot && hookShot.type && !preset.functionPreferences.hook.includes(hookShot.type)) {
      addWarning(
        'HOOK_TYPE_MISMATCH',
        `钩子镜类别 (${hookShot.type}) 不在 ${preset.name} 推荐列表 (${preset.functionPreferences.hook.join('/')}) 内`,
        { hookType: hookShot.type, preferred: preset.functionPreferences.hook }
      )
    }

    // Consecutive same-type check & transition check
    let runType = ''
    let runLen = 0
    for (let i = 0; i < p.shots.length; i += 1) {
      const s = p.shots[i]
      if (!s.type) {
        runType = ''
        runLen = 0
        continue
      }
      if (s.type === runType) {
        runLen += 1
        if (runLen === preset.maxConsecutiveSameType + 1) {
          addWarning(
            'CONSECUTIVE_SAME_TYPE_EXCEEDED',
            `连续 ${runLen} 个 ${s.type} 镜头超过上限 (${preset.maxConsecutiveSameType})`,
            { type: s.type, runLen, cap: preset.maxConsecutiveSameType }
          )
        }
      } else {
        if (runType && !s.transition) {
          addWarning(
            'MISSING_SWITCH_TRANSITION',
            `镜头 ${i} 从 ${runType} 切换至 ${s.type} 缺少转场设计`,
            { index: i, from: runType, to: s.type }
          )
        }
        runType = s.type
        runLen = 1
      }
    }
  }

  // Disclosure & licensing checks
  if (p.aiGeneratedLabel !== null) {
    evaluatedCount += 1
    if (!p.aiGeneratedLabel) {
      addWarning('MISSING_AI_LABEL', '缺少 AI 生成标识，发布前须补齐披露标记', { field: 'aiGeneratedLabel' })
    }
  }
  if (p.brollLicensed !== null) {
    evaluatedCount += 1
    if (!p.brollLicensed) {
      addWarning('MISSING_BROLL_LICENSE', '缺少实拍素材商用授权记录', { field: 'brollLicensed' })
    }
  }
  if (p.portraitConsent !== null) {
    evaluatedCount += 1
    if (!p.portraitConsent) {
      addWarning('MISSING_PORTRAIT_CONSENT', '缺少真人肖像授权声明', { field: 'portraitConsent' })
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
    exempted: exemptions.length > 0,
    evaluatedCount,
    presetId: preset.id,
    presetName: preset.name,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function recommendShotReallocation(raw = {}) {
  const validation = validateShotAllocation(raw)
  const preset = lookupShotAllocationPreset(validation.presetId) || SHOT_ALLOCATION_PRESETS[0]
  const suggestions = []

  for (const w of validation.warnings) {
    if (w.code === 'RATIO_OUT_OF_BAND' && w.detail) {
      const { type, value, band } = w.detail
      if (value > band[1]) {
        suggestions.push({
          type,
          direction: 'reduce',
          delta: Number((value - band[1]).toFixed(3)),
          message: `建议降低 ${type} 占比至 ${band[1]} 以内，把富余时长转给 ${preset.dominantType === type ? 'live_broll / code_motion' : preset.dominantType}`,
        })
      } else if (value < band[0]) {
        suggestions.push({
          type,
          direction: 'increase',
          delta: Number((band[0] - value).toFixed(3)),
          message: `建议提高 ${type} 占比至至少 ${band[0]}，增强${preset.name}表现力`,
        })
      }
    } else if (w.code === 'CONSECUTIVE_SAME_TYPE_EXCEEDED' && w.detail) {
      suggestions.push({
        type: w.detail.type,
        direction: 'break_run',
        delta: 1,
        message: `在连续 ${w.detail.type} 镜头中插入对比镜（如 code_motion 或 live_broll），保持节奏变化`,
      })
    } else if (w.code === 'HOOK_TYPE_MISMATCH' && w.detail) {
      suggestions.push({
        type: w.detail.hookType,
        direction: 'swap_hook',
        delta: 1,
        message: `建议将首镜替换为 ${w.detail.preferred.join(' / ')} 以提升前 3 秒留存`,
      })
    }
  }

  return {
    advisoryOnly: true,
    hardBlock: false,
    status: validation.status,
    presetId: preset.id,
    presetName: preset.name,
    suggestions,
    sourceTier: 'prior',
  }
}

export function buildShotAllocationSnapshot(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const validation = validateShotAllocation(input)
  const reallocation = recommendShotReallocation(input)
  const presets = filterShotAllocationPresets({
    format: input.format,
    dominantType: input.dominantType,
  })
  return {
    version: 'v3.0.134',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    types: SHOT_ALLOCATION_TYPES,
    totalPresets: SHOT_ALLOCATION_PRESETS.length,
    filteredPresetCount: presets.length,
    presets,
    validation,
    reallocation,
  }
}
