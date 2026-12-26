/**
 * Phase 52 — Pre-Render Research Brief Gate (`research-brief-gate.js`).
 *
 * Implements a bounded, verifiable "Think → Search → Distill → Render" step
 * before heavy or stylized shots enter rendering:
 * - Draws curated starting repos from `aesthetic-search-guide.js` (no wandering).
 * - Caps scope to 1–3 key difficulties and 1–2 sources per difficulty (no context bloat).
 * - Requires valid HTTPS source URLs + concrete executable parameters (`adoptedParams`),
 *   preventing "I skimmed the README and learned the vibes" hand-waving.
 */

import { REFERENCE_DESIGN_SOURCES } from './aesthetic-search-guide.js'
import { isValidHttpUrl } from './asset-token-gate.js'

export const RESEARCH_BRIEF_ERRORS = Object.freeze({
  REQUIRED: 'RESEARCH_BRIEF_REQUIRED',
  SOURCE_URL_REQUIRED: 'RESEARCH_SOURCE_URL_REQUIRED',
  PARAMS_REQUIRED: 'RESEARCH_PARAMS_REQUIRED',
  MAX_DIFFICULTIES_EXCEEDED: 'RESEARCH_MAX_DIFFICULTIES_EXCEEDED',
  MAX_SOURCES_EXCEEDED: 'RESEARCH_MAX_SOURCES_EXCEEDED',
  AVOID_LIST_REQUIRED: 'RESEARCH_AVOID_LIST_REQUIRED',
})

const TOPIC_KEYWORDS = [
  { re: /prism|体积光|丁达尔|volumetric|shader|glsl|light|棱镜|光束/i, match: ['glsl', 'shader', 'webgl', 'volumetric', '体积雾', '光效应'] },
  { re: /portal|传送门|transition|转场|flip|morph|svg/i, match: ['gsap', 'flip', '转场', 'svg', '动效'] },
  { re: /3d|title|字体|排版|typography|text|文字|海报/i, match: ['文字动效', '排版', '字体', 'three.js', 'webgl'] },
  { re: /blender|cycles|室内|建筑|建模|街景/i, match: ['blender', 'hdri', 'pbr', '3d'] },
  { re: /pixel|像素|voxel|游戏|character|角色|skeleton/i, match: ['three.js', '2d角色', '3d骨架', 'remotion'] },
  { re: /beat|bpm|audio|sfx|音效|鼓点|卡点/i, match: ['bpm', 'sfx', 'foley', '音效', '音画同步'] },
  { re: /color|调色|lut|film|胶卷|grade/i, match: ['调色', 'lut', 'agx', '颗粒'] },
]

/**
 * Return up to `limit` high-signal starting references from `REFERENCE_DESIGN_SOURCES`
 * for a given shot difficulty description.
 */
export function suggestReferenceRepos(topic = '', { limit = 3 } = {}) {
  const safeLimit = Math.max(1, Math.min(5, Number(limit) || 3))
  const text = String(topic || '').trim().toLowerCase()
  const boostedTokens = new Set(text.split(/[\s,，/、;；]+/).filter(t => t.length >= 2))
  for (const rule of TOPIC_KEYWORDS) {
    if (rule.re.test(text)) {
      for (const m of rule.match) boostedTokens.add(m.toLowerCase())
    }
  }

  const scored = REFERENCE_DESIGN_SOURCES.map(src => {
    const hay = `${src.domain} ${src.category}`.toLowerCase()
    let score = 0
    for (const tok of boostedTokens) {
      if (hay.includes(tok)) score += 1
    }
    return { ...src, score }
  })

  scored.sort((a, b) => b.score - a.score)
  const matched = scored.filter(s => s.score > 0).slice(0, safeLimit)
  return (matched.length > 0 ? matched : scored.slice(0, safeLimit)).map(({ domain, category, score }) => ({
    url: domain.startsWith('http') ? domain : `https://${domain}`,
    domain,
    category,
    score,
  }))
}

/**
 * Verify a structured pre-render `researchBrief` before rendering proceeds.
 *
 * Expected shape:
 * {
 *   difficulties: [
 *     {
 *       topic: '棱镜暗场丁达尔体积光',
 *       sources: [{ url: 'https://github.com/...', note: '学习了双层光雾衰减' }],
 *       adoptedParams: ['half-res volumetric cone', 'radial noise falloff'],
 *       avoidPatterns: ['pure black starfield', 'static white dots'],
 *     }
 *   ]
 * }
 */
export function verifyResearchBrief(
  brief = null,
  { maxDifficulties = 3, maxSourcesPerDifficulty = 2, requireAvoidList = false } = {}
) {
  const issues = []
  if (!brief || typeof brief !== 'object' || !Array.isArray(brief.difficulties) || brief.difficulties.length === 0) {
    return {
      ok: false,
      issues: [{
        code: RESEARCH_BRIEF_ERRORS.REQUIRED,
        message: '缺少渲染前研学简报（researchBrief.difficulties）；请先挑选 1–3 个核心难点完成资料检索与参数提炼。',
      }],
      summary: { difficultyCount: 0, totalSources: 0, totalParams: 0 },
    }
  }

  if (brief.difficulties.length > maxDifficulties) {
    issues.push({
      code: RESEARCH_BRIEF_ERRORS.MAX_DIFFICULTIES_EXCEEDED,
      message: `研学难点数量 (${brief.difficulties.length}) 超过上限 ${maxDifficulties}，请聚焦最关键的 1–${maxDifficulties} 个镜头，避免上下文膨胀。`,
    })
  }

  let totalSources = 0
  let totalParams = 0

  for (const [idx, item] of brief.difficulties.entries()) {
    const label = String(item?.topic || `difficulty-${idx + 1}`).trim()
    const sources = Array.isArray(item?.sources) ? item.sources : []
    const validSources = sources.filter(s => isValidHttpUrl(typeof s === 'string' ? s : s?.url))

    if (validSources.length === 0) {
      issues.push({
        code: RESEARCH_BRIEF_ERRORS.SOURCE_URL_REQUIRED,
        topic: label,
        message: `难点「${label}」缺少有效的 HTTP(S) 参考资料 URL（如 GitHub 仓库或设计案例链接）。`,
      })
    } else if (sources.length > maxSourcesPerDifficulty) {
      issues.push({
        code: RESEARCH_BRIEF_ERRORS.MAX_SOURCES_EXCEEDED,
        topic: label,
        message: `难点「${label}」参考源数量 (${sources.length}) 超过上限 ${maxSourcesPerDifficulty}，请精选 1–${maxSourcesPerDifficulty} 个高相关实现。`,
      })
    }
    totalSources += validSources.length

    const rawParams = item?.adoptedParams
    const paramCount = Array.isArray(rawParams)
      ? rawParams.filter(p => String(p || '').trim().length > 0).length
      : (rawParams && typeof rawParams === 'object' ? Object.keys(rawParams).length : 0)

    if (paramCount === 0) {
      issues.push({
        code: RESEARCH_BRIEF_ERRORS.PARAMS_REQUIRED,
        topic: label,
        message: `难点「${label}」未提炼任何可执行参数（adoptedParams 为空）；禁止只看 README 凭感觉开跑。`,
      })
    }
    totalParams += paramCount

    if (requireAvoidList) {
      const avoid = Array.isArray(item?.avoidPatterns) ? item.avoidPatterns.filter(Boolean) : []
      if (avoid.length === 0) {
        issues.push({
          code: RESEARCH_BRIEF_ERRORS.AVOID_LIST_REQUIRED,
          topic: label,
          message: `难点「${label}」缺少明确避坑项（avoidPatterns）。`,
        })
      }
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    summary: {
      difficultyCount: brief.difficulties.length,
      totalSources,
      totalParams,
    },
  }
}
