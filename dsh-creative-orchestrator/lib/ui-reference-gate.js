/**
 * Phase 49 — Mandatory UI & Unknown-Visual Reference Search Gate (`ui-reference-gate.js`).
 *
 * Solves the failure mode where LLMs assume they "already know" how third-party
 * web UIs (ChatGPT / Gemini / DeepSeek / Qwen / Google Search, etc.) look and
 * skip web search to hand-draw a generic cloned CSS template.
 *
 * Pure ES module, zero external dependencies.
 */

import { isValidHttpUrl } from './asset-token-gate.js'

export const UI_GATE_ERRORS = Object.freeze({
  MISSING_REFERENCE: 'UI_REFERENCE_MISSING',
  SOURCE_URL_REQUIRED: 'UI_SOURCE_URL_REQUIRED',
  TEMPLATE_CLONE_DETECTED: 'UI_TEMPLATE_CLONE_DETECTED',
  HANDDRAWN_FALLBACK_BLOCKED: 'UI_HANDDRAWN_FALLBACK_BLOCKED',
})

export const KNOWN_UI_BRANDS = Object.freeze([
  Object.freeze({ id: 'chatgpt', label: 'ChatGPT', patterns: Object.freeze([/\bchatgpt\b/i, /\bopenai\b/i]) }),
  Object.freeze({ id: 'gemini', label: 'Gemini', patterns: Object.freeze([/\bgemini\b/i]) }),
  Object.freeze({ id: 'deepseek', label: 'DeepSeek', patterns: Object.freeze([/\bdeepseek\b/i]) }),
  Object.freeze({ id: 'qwen', label: '通义千问 Qwen', patterns: Object.freeze([/\bqwen\b/i, /通义千问/]) }),
  Object.freeze({ id: 'claude', label: 'Claude', patterns: Object.freeze([/\bclaude\b/i]) }),
  Object.freeze({ id: 'google-search', label: 'Google 搜索', patterns: Object.freeze([/google\s*搜索/i, /google\s*search/i, /谷歌搜索/]) }),
  Object.freeze({ id: 'perplexity', label: 'Perplexity', patterns: Object.freeze([/\bperplexity\b/i]) }),
])

const GENERIC_UI_CONTEXT_PATTERN = /(网页端|界面|ui\s*界面|搜索页|对话框|截图|browser|web\s*ui|interface)/i

/**
 * Detect which third-party AI/search/web UI brands are referenced in a user prompt.
 * Only triggers brand-level UI gating when the prompt actually involves UI/interface context
 * OR explicitly names a known brand alongside search/display verbs.
 */
export function detectUiBrandTargets(promptText = '', { allowTextOnlyBrandMention = false } = {}) {
  const text = String(promptText || '')
  if (!text.trim()) return []
  const hasUiContext = GENERIC_UI_CONTEXT_PATTERN.test(text)
  const matched = []
  for (const brand of KNOWN_UI_BRANDS) {
    if (brand.patterns.some(re => re.test(text))) {
      matched.push({ id: brand.id, label: brand.label })
    }
  }
  // Round 14 — Require UI reference whenever ANY known UI brand is matched,
  // unless the caller explicitly opts out for text-only non-UI mentions.
  if (allowTextOnlyBrandMention && !hasUiContext) return []
  return matched
}

function matchesBrand(entry = {}, brand) {
  const brandDef = KNOWN_UI_BRANDS.find(b => b.id === brand.id) || brand
  const patterns = Array.isArray(brandDef.patterns) ? brandDef.patterns : []
  const haystack = [
    entry.brand,
    entry.target,
    entry.id,
    entry.name,
    entry.label,
    entry.purpose,
    entry.assetPath,
    entry.filePath,
  ].filter(Boolean).join(' ')
  return brand.id === String(entry.brand || entry.id || '').toLowerCase().trim() ||
    brand.id === haystack.toLowerCase().trim() ||
    patterns.some(re => re.test(haystack))
}

/**
 * Verify that every detected UI brand in `promptText` is backed by a real,
 * sourced, non-cloned reference entry before code generation/rendering proceeds.
 *
 * Each entry in `references` may look like:
 * { brand: 'chatgpt', kind: 'ui', sourceUrl: 'https://...', assetPath: '/path/to/ui.png', sha256: '...' }
 */
export function verifyUiReferenceManifest({
  promptText = '',
  references = [],
  allowHanddrawnFallback = false,
  requireDistinctAssets = true,
  allowTextOnlyBrandMention = false,
} = {}) {
  const targets = detectUiBrandTargets(promptText, { allowTextOnlyBrandMention })
  if (targets.length === 0) {
    const skippedReason = allowTextOnlyBrandMention ? 'allowTextOnlyBrandMention=true (no UI context detected)' : 'no known UI brand matched'
    return { ok: true, required: false, skippedReason, targets: [], verified: [], issues: [] }
  }

  const list = Array.isArray(references) ? references : []
  const verified = []
  const issues = []
  const fingerprintToBrands = new Map()

  for (const target of targets) {
    const entry = list.find(item => item && typeof item === 'object' && matchesBrand(item, target))
    if (!entry) {
      issues.push({
        code: UI_GATE_ERRORS.MISSING_REFERENCE,
        brand: target.id,
        label: target.label,
        message: `未找到 ${target.label} 的真实 UI 参考图/截图记录；严禁凭记忆手绘或套用通用输入框模板。`,
      })
      continue
    }

    if (entry.handdrawn === true || entry.sourceType === 'handdrawn-template' || entry.isFallbackTemplate === true) {
      if (!allowHanddrawnFallback) {
        issues.push({
          code: UI_GATE_ERRORS.HANDDRAWN_FALLBACK_BLOCKED,
          brand: target.id,
          label: target.label,
          message: `${target.label} 被标记为手绘/模板兜底，已按硬规则拦截。请先联网检索真实界面截图。`,
        })
        continue
      }
    }

    if (!isValidHttpUrl(entry.sourceUrl)) {
      issues.push({
        code: UI_GATE_ERRORS.SOURCE_URL_REQUIRED,
        brand: target.id,
        label: target.label,
        message: `${target.label} 缺少有效的 HTTP(S) sourceUrl 检索来源，无法证明来自真实联网搜索。`,
      })
      continue
    }

    const fingerprint = String(entry.sha256 || entry.templateId || entry.assetPath || entry.filePath || '').trim()
    if (requireDistinctAssets && fingerprint) {
      const prev = fingerprintToBrands.get(fingerprint) || []
      prev.push(target.id)
      fingerprintToBrands.set(fingerprint, prev)
    }

    verified.push({
      brand: target.id,
      label: target.label,
      sourceUrl: String(entry.sourceUrl).trim(),
      assetPath: entry.assetPath || entry.filePath || null,
      sha256: entry.sha256 || null,
      assetToken: entry.assetToken || null,
    })
  }

  if (requireDistinctAssets) {
    for (const [fingerprint, brands] of fingerprintToBrands.entries()) {
      if (brands.length > 1) {
        issues.push({
          code: UI_GATE_ERRORS.TEMPLATE_CLONE_DETECTED,
          brands,
          fingerprint,
          message: `检测到 ${brands.join(' / ')} 复用了相同的参考文件或模板指纹 (${fingerprint.slice(0, 16)})，禁止不同品牌共用山寨套壳模板。`,
        })
      }
    }
  }

  return {
    ok: issues.length === 0,
    required: true,
    targets,
    verified,
    issues,
  }
}

/**
 * Convenience builder to generate a mandatory search-first checklist string
 * for the detected brands in a prompt.
 */
export function buildUiSearchChecklist(promptText = '') {
  const targets = detectUiBrandTargets(promptText)
  if (targets.length === 0) return ''
  const lines = [
    '【UI 真实性强制检索清单（未完成前禁止写渲染代码）】',
    ...targets.map((t, i) => `${i + 1}. 检索「${t.label}」最新网页端 UI 截图，登记 HTTPS sourceUrl 与独立素材文件（禁止与其它品牌共用模板）。`),
  ]
  return lines.join('\n')
}
