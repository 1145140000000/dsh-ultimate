/**
 * Phase 43 v2 content-growth, image-generation capability & dynamic pacing helpers.
 */
const PROVIDER_ENV_MAP = {
  openai: ['OPENAI_API_KEY'],
  dashscope: ['DASHSCOPE_API_KEY', 'ALIYUN_API_KEY'],
  gemini: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
  fal: ['FAL_KEY', 'FAL_API_KEY'],
  comfyui: ['COMFYUI_URL', 'COMFYUI_BASE_URL'],
}

export function resolveImageGenerationCapability({ provider = 'auto', env = process.env, config = {} } = {}) {
  const normalized = String(provider || 'auto').toLowerCase()
  const configuredProviders = Object.entries(PROVIDER_ENV_MAP)
    .filter(([name, keys]) => {
      const cfgKey = config?.providers?.[name]?.apiKey || config?.providers?.[name]?.endpoint
      return Boolean(cfgKey) || keys.some((k) => Boolean(String(env?.[k] || '').trim()))
    })
    .map(([name]) => name)

  if (normalized !== 'auto' && normalized !== 'none') {
    const available = configuredProviders.includes(normalized)
    if (available) {
      return { ok: true, available: true, provider: normalized, configuredProviders, capability: 'image-generation' }
    }
    return buildImageGenerationErrorContract({ provider: normalized, reason: 'MISSING_API_KEY', configuredProviders })
  }

  if (configuredProviders.length > 0) {
    return { ok: true, available: true, provider: configuredProviders[0], configuredProviders, capability: 'image-generation' }
  }
  return buildImageGenerationErrorContract({ provider: 'none', reason: 'MISSING_API_KEY', configuredProviders })
}

export function buildImageGenerationErrorContract({ provider = 'none', reason = 'MISSING_API_KEY' } = {}) {
  return {
    ok: false,
    code: reason,
    provider,
    capability: 'image-generation',
    howToFix: 'Configure an image-generation provider API key via creative_setup_apply or environment variables before invoking image generation.',
  }
}

export function auditHookVariants({ variants = [], targetPlatform = 'douyin' } = {}) {
  const list = Array.isArray(variants) ? variants.filter(Boolean) : []
  const scored = list.map((text, idx) => {
    const s = String(text).trim()
    const hasNumericOrMetric = /[0-9一二三四五六七八九十]+(\.[0-9]+)?(%|倍|万|亿|秒|分钟|步|条)/.test(s)
    const hasOutcomeCue = /对比|实测|复盘|拆解|避坑|清单|结果|结论/.test(s)
    const hasContrastOrQuestion = /[?？]|却|但|为什么|别再|真正/.test(s)
    const lengthOk = s.length >= 6 && s.length <= 48
    const score =
      (hasNumericOrMetric ? 40 : 0) +
      (hasOutcomeCue ? 30 : 0) +
      (hasContrastOrQuestion ? 15 : 0) +
      (lengthOk ? 15 : -15)
    return {
      index: idx,
      text: s,
      platform: targetPlatform,
      score,
      hasResultFirst: hasNumericOrMetric || hasOutcomeCue,
      lengthOk,
      riskFlags: [
        ...(hasNumericOrMetric || hasOutcomeCue ? [] : ['missing-explicit-outcome']),
        ...(lengthOk ? [] : ['opening-length-out-of-band']),
      ],
    }
  })
  const ranked = scored.sort((a, b) => (b.score - a.score) || (a.index - b.index))
  return { ok: true, platform: targetPlatform, count: ranked.length, rankedVariants: ranked }
}

export function unpackReferenceBeats({ transcript = '', shots = [], durationSec = 0 } = {}) {
  const shotList = Array.isArray(shots) ? shots : []
  const shotDur = shotList.reduce((acc, s) => acc + (Number(s?.durationSec) || 0), 0)
  const totalDur = Number(durationSec) > 0 ? Number(durationSec) : shotDur
  const segments = String(transcript || '')
    .split(/[。！？.!?;\n]+/)
    .map((t) => t.trim())
    .filter(Boolean)
  const segCount = segments.length || shotList.length || 4
  const hookWeight = Math.min(0.25, Math.max(0.08, 1 / Math.max(4, segCount * 2)))
  const ctaWeight = totalDur > 0 && totalDur <= 20 ? 0.1 : 0.14
  const remaining = Math.max(0.2, 1 - hookWeight - ctaWeight)
  const setupWeight = Number((remaining * 0.38).toFixed(4))
  const payoffWeight = Number(Math.max(0.05, 1 - hookWeight - ctaWeight - setupWeight).toFixed(4))
  const toSec = (w) => (totalDur > 0 ? Number((totalDur * w).toFixed(2)) : null)
  return {
    ok: true,
    shotCount: shotList.length,
    segmentCount: segments.length,
    totalDurationSec: Number(totalDur.toFixed(2)),
    transcriptChars: String(transcript || '').length,
    beatMap: [
      { phase: 'hook', sharePct: Number((hookWeight * 100).toFixed(2)), durationSec: toSec(hookWeight) },
      { phase: 'setup', sharePct: Number((setupWeight * 100).toFixed(2)), durationSec: toSec(setupWeight) },
      { phase: 'payoff', sharePct: Number((payoffWeight * 100).toFixed(2)), durationSec: toSec(payoffWeight) },
      { phase: 'cta', sharePct: Number((ctaWeight * 100).toFixed(2)), durationSec: toSec(ctaWeight) },
    ],
  }
}

const PLATFORM_PROFILES = {
  douyin: { aspectRatio: '9:16', width: 1080, height: 1920, fps: 30, maxDurationSec: 180, loudnessLufs: -14, safeMargins: { topPct: 12, bottomPct: 20 } },
  xiaohongshu: { aspectRatio: '9:16', width: 1080, height: 1920, fps: 30, maxDurationSec: 180, loudnessLufs: -14, safeMargins: { topPct: 12, bottomPct: 20 } },
  bilibili: { aspectRatio: '16:9', width: 1920, height: 1080, fps: 60, maxDurationSec: 3600, loudnessLufs: -14, safeMargins: { topPct: 6, bottomPct: 10 } },
  youtube: { aspectRatio: '16:9', width: 1920, height: 1080, fps: 60, maxDurationSec: 43200, loudnessLufs: -14, safeMargins: { topPct: 8, bottomPct: 12 } },
}

export function buildPublishSpecPack({ masterVideoPath = '', platforms = ['douyin', 'xiaohongshu', 'youtube'], overrides = {} } = {}) {
  const specs = {}
  for (const p of (Array.isArray(platforms) ? platforms : [])) {
    const key = String(p || '').toLowerCase()
    const base = PLATFORM_PROFILES[key] || PLATFORM_PROFILES.youtube
    const custom = overrides?.[key] || {}
    specs[key] = { ...base, ...custom, safeMargins: { ...base.safeMargins, ...(custom.safeMargins || {}) }, autoPublish: false }
  }
  return { ok: true, masterVideoPath, specs }
}
