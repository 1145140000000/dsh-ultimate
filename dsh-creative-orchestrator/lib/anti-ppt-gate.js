/**
 * Deterministic Anti-PPT Quality Gate for DSH-Ultimate (`v3.0.46`).
 *
 * Evaluates a reel specification against concrete pacing, reuse, real-asset,
 * static-hold, and art-text rules without fabricating render status.
 */

function toFiniteNonNeg(value, fallback = 0) {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) return fallback
  return n
}

function toStringList(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const out = []
  for (const item of value) {
    if (typeof item !== 'string') continue
    const clean = item.replace(/[\u0000-\u001f\u007f]/g, '').trim()
    if (!clean || seen.has(clean)) continue
    seen.add(clean)
    out.push(clean)
  }
  return out
}

function resolveShotMetrics(shotsInput, durationSecInput) {
  let shotCount = 0
  let inferredDuration = 0

  if (Array.isArray(shotsInput)) {
    shotCount = shotsInput.length
    for (const s of shotsInput) {
      if (s && typeof s === 'object') {
        if (Number.isFinite(Number(s.durationSec)) && Number(s.durationSec) > 0) {
          inferredDuration += Number(s.durationSec)
        } else if (
          Number.isFinite(Number(s.endSec)) &&
          Number.isFinite(Number(s.startSec)) &&
          Number(s.endSec) > Number(s.startSec)
        ) {
          inferredDuration += Number(s.endSec) - Number(s.startSec)
        }
      }
    }
  } else if (shotsInput !== undefined && shotsInput !== null) {
    const n = Number(shotsInput)
    if (Number.isFinite(n) && n > 0) {
      shotCount = Math.floor(n)
    }
  }

  const rawDur = Number(durationSecInput)
  const durationSec = Number.isFinite(rawDur) && rawDur > 0
    ? rawDur
    : (inferredDuration > 0 ? inferredDuration : 0)

  const avgShotSec = (durationSec > 0 && shotCount > 0)
    ? Number((durationSec / shotCount).toFixed(3))
    : 0

  return { durationSec: Number(durationSec.toFixed(3)), shotCount, avgShotSec }
}

/**
 * Evaluate a reel specification against the Anti-PPT quality gate.
 *
 * @param {object} spec
 * @returns {{
 *   passed: boolean,
 *   score: number,
 *   violations: string[],
 *   warnings: string[],
 *   suggestions: string[],
 *   metrics: object
 * }}
 */
const PLACEHOLDER_PATTERNS = Object.freeze([
  { id: 'VIDEO_PLACEHOLDER', re: /\bVIDEO\s+PLACEHOLDER\b/i },
  { id: 'PLACEHOLDER', re: /\bPLACEHOLDER\b/i },
  { id: 'TBD', re: /\bTBD\b/ },
  { id: 'TODO', re: /\bTODO\b/ },
  { id: 'WAIT_REPLACE_ASSET', re: /待替换素材/ },
])

/**
 * Scans visible text/metadata or HTML (stripping <script>/<style> blocks) for
 * unreplaced placeholder markers such as `VIDEO PLACEHOLDER`, `TBD`, `TODO`,
 * or `待替换素材`.
 */
export function detectPlaceholderMarkers(input) {
  if (!input) return []
  let text = ''
  if (typeof input === 'string') {
    text = input
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<!--([\s\S]*?)-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')
  } else if (Array.isArray(input)) {
    text = input.filter(x => typeof x === 'string').join(' ')
  }
  if (!text.trim()) return []
  const hits = []
  for (const { id, re } of PLACEHOLDER_PATTERNS) {
    if (re.test(text)) hits.push(id)
  }
  return hits
}

export function evaluateAntiPptGate(spec = {}) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
    return {
      passed: false,
      score: 0,
      violations: ['spec 必须是有效的 JSON 对象'],
      warnings: [],
      suggestions: ['请传入包含 durationSec、shots、usedPresets、usedTransitions、realAssetCount 的对象'],
      metrics: {
        durationSec: 0,
        shotCount: 0,
        avgShotSec: 0,
        maxStaticHoldSec: 0,
        presetCount: 0,
        transitionCount: 0,
        realAssetCount: 0,
        artTextEnabled: false,
        artTextUsed: false,
        bpm: null,
      },
    }
  }

  const { durationSec, shotCount, avgShotSec } = resolveShotMetrics(spec.shots, spec.durationSec)
  const usedPresets = toStringList(spec.usedPresets)
  const usedTransitions = toStringList(spec.usedTransitions)
  const realAssetCount = Math.floor(toFiniteNonNeg(spec.realAssetCount, 0))
  const maxStaticHoldSec = Number(toFiniteNonNeg(spec.maxStaticHoldSec, 0).toFixed(3))
  const artTextEnabled = Boolean(spec.artTextEnabled)
  const artTextUsed = Boolean(spec.artTextUsed)
  const rawBpm = Number(spec.bpm)
  const bpm = Number.isFinite(rawBpm) && rawBpm > 0 ? Math.round(rawBpm) : null

  const violations = []
  const warnings = []
  const suggestions = []
  let score = 100

  if (durationSec <= 0) {
    violations.push('缺少有效的成片时长 (durationSec <= 0)')
    suggestions.push('请指定正数 durationSec，或在 shots 数组中提供每个镜头的 durationSec')
    score -= 20
  }

  if (shotCount <= 0) {
    violations.push('未提供有效分镜 (shots = 0)')
    suggestions.push('请按节拍拆分分镜，确保 shotCount >= 1')
    score -= 25
  } else if (avgShotSec > 3.0) {
    violations.push(`PPT 节奏风险：平均镜长 ${avgShotSec}s 超过 3.0s 阈值`)
    suggestions.push('将长镜头按节拍切分（如 128 BPM 下每 2~4 拍一镜，建议平均镜长 <= 1.5s）')
    score -= 25
  } else if (avgShotSec > 2.2) {
    warnings.push(`节奏偏慢：平均镜长 ${avgShotSec}s（建议 <= 2.0s，黄金区间 <= 1.5s）`)
    suggestions.push('可增加局部推拉、卡点切镜或分屏节奏提升动态密度')
    score -= 10
  }

  if (maxStaticHoldSec > 2.5) {
    violations.push(`最长静止停留 ${maxStaticHoldSec}s 超过 2.5s 上限，易呈现静态 PPT 观感`)
    suggestions.push('为静止段落增加慢速运镜、视差位移、粒子或字幕动态高亮')
    score -= 20
  } else if (maxStaticHoldSec > 1.5) {
    warnings.push(`静止停留偏长：${maxStaticHoldSec}s（建议 <= 1.5s）`)
    suggestions.push('检查最长停留镜头，补充 Ken Burns / 缓动缩放或光学微动')
    score -= 8
  }

  if (usedPresets.length === 0) {
    violations.push('0 预设复用：未复用任何内置舞台/动效配方 (usedPresets 为空)')
    suggestions.push('至少复用 1~3 个内置配方（如 apple-obsidian-hero、glsl-black-hole、kinetic-os-tunnel）')
    score -= 20
  }

  if (usedTransitions.length === 0) {
    violations.push('0 转场复用：未指定任何 AE/无缝转场 (usedTransitions 为空)')
    suggestions.push('至少添加 1 种平滑转场（如 ae-whip-pan、ae-zoom-blur、ae-luma-fade）避免硬切 PPT')
    score -= 15
  }

  if (realAssetCount === 0) {
    violations.push('缺少真实素材：realAssetCount = 0')
    suggestions.push('引入实拍/网络/抠图主体或真实纹理素材，避免纯色块文字堆砌')
    score -= 20
  }

  if (artTextEnabled && !artTextUsed) {
    warnings.push('已开启 autoArtText，但当前规格未实际启用艺术字 (artTextUsed = false)')
    suggestions.push('在标题或关键爆点镜头启用艺术字配方，或如无需艺术字请在 studio-config 中关闭 autoArtText')
    score -= 10
  }

  // Optional motion continuity checks (only penalize when explicitly set)
  const hasVelocityHandoff = typeof spec.hasVelocityHandoff === 'boolean' ? spec.hasVelocityHandoff : null
  const hasMicroDrift = typeof spec.hasMicroDrift === 'boolean' ? spec.hasMicroDrift : null
  const staggeredLayers = spec.staggeredLayers !== undefined && Number.isFinite(Number(spec.staggeredLayers))
    ? Math.max(0, Math.floor(Number(spec.staggeredLayers)))
    : null
  const avgTransitionMs = spec.avgTransitionMs !== undefined && Number.isFinite(Number(spec.avgTransitionMs)) && Number(spec.avgTransitionMs) >= 0
    ? Math.round(Number(spec.avgTransitionMs))
    : null

  if (hasVelocityHandoff === false) {
    warnings.push('未启用跨镜头动量继承 (hasVelocityHandoff = false)，切镜易生硬断裂')
    suggestions.push('在转场处接入 evaluateVelocityHandoff() 或 whip-pan / zoom-through 曲线')
    score -= 6
  }
  if (hasMicroDrift === false) {
    warnings.push('未启用相机微呼吸漂移 (hasMicroDrift = false)，静止段落易显死帧')
    suggestions.push('接入 evaluateParallaxDrift() 为前后景添加轻微有机视差漂移')
    score -= 6
  }
  if (staggeredLayers === 0) {
    warnings.push('多元素入场无相位差 (staggeredLayers = 0)，元素同帧齐出显呆板')
    suggestions.push('使用 evaluateStaggerPhase() 给标题/主体/角标错开 55~90ms 相位')
    score -= 5
  }
  if (avgTransitionMs !== null && avgTransitionMs > 650) {
    warnings.push(`平均转场耗时偏长 (${avgTransitionMs}ms > 650ms)，易拖慢节奏`)
    suggestions.push('参考快节奏示例将常规转场压缩至 220~480ms')
    score -= 5
  }

  const placeholderCandidates = []
  if (typeof spec.html === 'string') placeholderCandidates.push(...detectPlaceholderMarkers(spec.html))
  if (typeof spec.title === 'string') placeholderCandidates.push(...detectPlaceholderMarkers(spec.title))
  if (Array.isArray(spec.placeholderTexts)) placeholderCandidates.push(...detectPlaceholderMarkers(spec.placeholderTexts))
  if (Array.isArray(spec.placeholderMatches)) {
    for (const m of spec.placeholderMatches) {
      if (typeof m === 'string' && m.trim()) placeholderCandidates.push(m.trim())
    }
  }
  const placeholderMatches = [...new Set(placeholderCandidates)]
  if (placeholderMatches.length > 0) {
    violations.push(`检测到未替换占位标记: ${placeholderMatches.join(', ')}`)
    suggestions.push('请将所有 VIDEO PLACEHOLDER / PLACEHOLDER / TBD / TODO / 待替换素材 替换为真实素材与成片标题')
    score -= 35
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)))
  return {
    passed: violations.length === 0,
    score: finalScore,
    violations,
    warnings,
    suggestions,
    metrics: {
      durationSec,
      shotCount,
      avgShotSec,
      maxStaticHoldSec,
      presetCount: usedPresets.length,
      transitionCount: usedTransitions.length,
      realAssetCount,
      artTextEnabled,
      artTextUsed,
      bpm,
      hasVelocityHandoff,
      hasMicroDrift,
      staggeredLayers,
      avgTransitionMs,
      placeholderMatches,
    },
  }
}
