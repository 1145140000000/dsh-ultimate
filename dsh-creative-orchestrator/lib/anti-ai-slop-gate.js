/**
 * Anti-AI-Slop Restraint Design Gate (`v3.0.65`, ESM).
 *
 * Deterministically inspects generated stage HTML / CSS / explicit design metrics
 * for common "AI slop" visual habits:
 *   1. Excessive high-saturation accent colors (> 2 distinct accents)
 *   2. Bare `linear` easing on transitions/animations (excluding explicit
 *      spin/orbit/marquee/progress or `allow-linear` comment-whitelisted rules)
 *   3. Over-stacked glassmorphism (`backdrop-filter: blur(...)` > 2 layers)
 *   4. Cramped whitespace (`whitespaceRatio < 0.30`, light warning `< 0.35`)
 *   5. Cheap AI rainbow/neon purple-cyan gradients & heavy `box-shadow` stacking
 *
 * Returns `{ passed, score, violations, warnings, suggestions, metrics }` with
 * honest scoring and strict `NaN`/`±Infinity`/prototype-key guards.
 */

const BLOCKED_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const LINEAR_ALLOW_RE = /allow-linear|spin|rotate|orbit|marquee|progress|loader|ticker|morphring/i

function finiteNum(val, fallback = null) {
  if (val === null || val === undefined || val === '') return fallback
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function clamp(val, min, max) {
  const n = Number(val)
  if (n === Infinity) return max
  if (n === -Infinity) return min
  if (!Number.isFinite(n)) return min
  if (n < min) return min
  if (n > max) return max
  return n
}

function normalizeHex(raw) {
  if (typeof raw !== 'string') return null
  const s = raw.trim().toLowerCase()
  if (BLOCKED_PROTO_KEYS.has(s)) return null
  const m6 = s.match(/^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/)
  if (m6) return `#${m6[1]}`
  const m3 = s.match(/^#([0-9a-f]{3})(?:[0-9a-f])?$/)
  if (m3) {
    const [r, g, b] = m3[1]
    return `#${r}${r}${g}${g}${b}${b}`
  }
  return null
}

function hexToHsl(hex) {
  const norm = normalizeHex(hex)
  if (!norm) return null
  const r = parseInt(norm.slice(1, 3), 16) / 255
  const g = parseInt(norm.slice(3, 5), 16) / 255
  const b = parseInt(norm.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  const l = (max + min) / 2
  if (d === 0) return { h: 0, s: 0, l, hex: norm }
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
  else if (max === g) h = ((b - r) / d + 2) / 6
  else h = ((r - g) / d + 4) / 6
  return { h: h * 360, s, l, hex: norm }
}

function extractCssFromHtml(html) {
  if (typeof html !== 'string') return ''
  const chunks = []
  const styleRe = /<style\b[^>]*>([\s\S]*?)<\/style>/gi
  let m
  while ((m = styleRe.exec(html)) !== null) {
    chunks.push(m[1])
  }
  const inlineRe = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi
  while ((m = inlineRe.exec(html)) !== null) {
    chunks.push(m[1] || m[2] || '')
  }
  return chunks.join('\n')
}

function isSaturatedAccent(hsl) {
  if (!hsl) return false
  return hsl.s >= 0.38 && hsl.l >= 0.16 && hsl.l <= 0.84
}

function collectHighSatAccents(cssText, explicitAccents) {
  const seenBuckets = new Map()
  const addColor = (raw) => {
    const hsl = hexToHsl(raw)
    if (!isSaturatedAccent(hsl)) return
    // Cluster near-identical hues (within 18 deg) so subtle alpha/tint variants count as one accent
    const bucket = Math.round(hsl.h / 18) % 20
    if (!seenBuckets.has(bucket)) seenBuckets.set(bucket, hsl.hex)
  }

  if (Array.isArray(explicitAccents) && explicitAccents.length > 0) {
    for (const c of explicitAccents) {
      if (typeof c === 'string' && !BLOCKED_PROTO_KEYS.has(c.trim())) {
        addColor(c)
      }
    }
    return [...seenBuckets.values()]
  }

  // Fallback: extract saturated hex literals from CSS (ignore HTML body text)
  const hexRe = /#[0-9a-fA-F]{3,8}\b/g
  let m
  while ((m = hexRe.exec(cssText)) !== null) {
    addColor(m[0])
  }
  return [...seenBuckets.values()]
}

function countDisallowedBareLinear(cssText, explicitTimings) {
  let count = 0
  let whitelisted = 0

  if (Array.isArray(explicitTimings)) {
    for (const t of explicitTimings) {
      if (typeof t !== 'string' || BLOCKED_PROTO_KEYS.has(t)) continue
      if (/\blinear\b/i.test(t) && !/linear-gradient/i.test(t)) {
        if (LINEAR_ALLOW_RE.test(t)) whitelisted++
        else count++
      }
    }
  }

  const lines = String(cssText || '').split(/\r?\n/)
  let lastSelector = ''
  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed.includes('{')) {
      lastSelector = trimmed.slice(0, trimmed.indexOf('{'))
    }
    const declRe = /(?:transition|animation)(?:-timing-function)?\s*:\s*([^;}]+)/gi
    let m
    while ((m = declRe.exec(line)) !== null) {
      const value = m[1]
      if (!/\blinear\b/i.test(value)) continue
      if (LINEAR_ALLOW_RE.test(line) || LINEAR_ALLOW_RE.test(lastSelector) || LINEAR_ALLOW_RE.test(value)) {
        whitelisted++
      } else {
        count++
      }
    }
  }
  return { count, whitelisted }
}

function countBackdropBlurLayers(cssText) {
  const lines = String(cssText || '').split(/\r?\n/)
  let count = 0
  for (const line of lines) {
    // Count at most once per line so `-webkit-backdrop-filter` + `backdrop-filter` pair counts as 1 layer
    if (/(?:-webkit-)?backdrop-filter\s*:\s*[^;}]*blur\s*\(/i.test(line)) {
      count++
    }
  }
  return count
}

function countRainbowGradients(cssText) {
  const gradRe = /(?:linear|radial|conic)-gradient\s*\(([^;{}]+)\)/gi
  let m
  let count = 0
  while ((m = gradRe.exec(String(cssText || ''))) !== null) {
    const body = m[1]
    const hexes = body.match(/#[0-9a-fA-F]{3,8}\b/g) || []
    const satColors = hexes.map(hexToHsl).filter(isSaturatedAccent)
    if (satColors.length < 2) continue

    const hasPurplePink = satColors.some(c => c.h >= 245 && c.h <= 345)
    const hasCyanBlue = satColors.some(c => c.h >= 170 && c.h <= 235)
    const uniqueHueBuckets = new Set(satColors.map(c => Math.round(c.h / 30) % 12))

    if ((hasPurplePink && hasCyanBlue) || uniqueHueBuckets.size >= 3) {
      count++
    }
  }
  return count
}

function countBoxShadowStats(cssText, explicitBoxShadowCount) {
  if (explicitBoxShadowCount !== null && explicitBoxShadowCount !== undefined) {
    const n = finiteNum(explicitBoxShadowCount, null)
    if (n !== null && n >= 0) {
      return { total: Math.floor(n), heavyStacked: n >= 4 ? 1 : 0 }
    }
  }
  const re = /box-shadow\s*:\s*([^;}]+)/gi
  let m
  let total = 0
  let heavyStacked = 0
  while ((m = re.exec(String(cssText || ''))) !== null) {
    const val = m[1].trim()
    if (!val || /^none$/i.test(val)) continue
    total++
    // Split on commas outside parentheses to count layered shadows
    const layers = val.split(/,(?![^(]*\))/).filter(s => s.trim().length > 0)
    if (layers.length >= 3) heavyStacked++
  }
  return { total, heavyStacked }
}

/**
 * Evaluates a stage HTML string or design descriptor against anti-AI-slop rules.
 */
export function evaluateAntiAiSlopGate(input) {
  const isString = typeof input === 'string'
  const opts = isString
    ? { html: input }
    : (input && typeof input === 'object' && !Array.isArray(input) ? input : {})

  const html = typeof opts.html === 'string' ? opts.html : ''
  const extraCss = typeof opts.css === 'string' ? opts.css : ''
  const cssText = [extractCssFromHtml(html), extraCss].filter(Boolean).join('\n')

  const violations = []
  const warnings = []
  const suggestions = []
  let score = 100

  // 1. Accent color restraint
  const highSatAccents = collectHighSatAccents(cssText, opts.accentColors)
  const highSatAccentCount = highSatAccents.length
  if (highSatAccentCount > 2) {
    const penalty = Math.min(30, 15 + (highSatAccentCount - 3) * 5)
    score -= penalty
    violations.push(`too-many-accents: detected ${highSatAccentCount} distinct high-saturation accent hues (max 2)`)
    suggestions.push('收敛至 1 个主强调色 + 中性色阶，避免视觉焦点分散。')
  } else if (highSatAccentCount === 2) {
    score -= 4
    warnings.push('dual-accent: detected 2 distinct high-saturation accents (prefer 1 primary accent)')
    suggestions.push('如非语义对比必需，建议优先使用单主强调色提升品牌克制感。')
  }

  // 2. Bare linear easing
  const linearStats = countDisallowedBareLinear(cssText, opts.transitionTimings)
  if (linearStats.count > 0) {
    const penalty = Math.min(30, linearStats.count * 10)
    score -= penalty
    violations.push(`bare-linear-easing: found ${linearStats.count} non-whitelisted linear transition/animation rule(s)`)
    suggestions.push('将普通位移/透明度的 linear 替换为弹簧或 cubic-bezier；确属匀速旋转/进度条请加 /* allow-linear */ 注释。')
  }

  // 3. Glassmorphism restraint
  const backdropBlurCount = countBackdropBlurLayers(cssText)
  if (backdropBlurCount > 2) {
    const penalty = Math.min(28, 12 + (backdropBlurCount - 3) * 4)
    score -= penalty
    violations.push(`glassmorphism-overuse: found ${backdropBlurCount} backdrop-filter blur layers (max 2)`)
    suggestions.push('将 backdrop-filter: blur() 控制在 1-2 层以内，避免廉价玻璃拟态堆砌与掉帧。')
  } else if (backdropBlurCount === 2) {
    score -= 3
    warnings.push('glassmorphism-borderline: found 2 backdrop-filter blur layers')
  }

  // 4. Whitespace ratio (explicitly provided only)
  let whitespaceRatio = null
  if (opts.whitespaceRatio !== undefined && opts.whitespaceRatio !== null) {
    const rawWs = finiteNum(opts.whitespaceRatio, null)
    if (rawWs === null) {
      warnings.push('invalid-whitespace-ratio: non-finite value ignored')
    } else {
      whitespaceRatio = Number(clamp(rawWs, 0, 1).toFixed(4))
      if (whitespaceRatio < 0.3) {
        score -= 20
        violations.push(`low-whitespace: whitespaceRatio=${whitespaceRatio} is below 0.30`)
        suggestions.push('留出至少 30%-40% 的呼吸留白区，削减多余边框和装饰元素。')
      } else if (whitespaceRatio < 0.35) {
        score -= 6
        warnings.push(`tight-whitespace: whitespaceRatio=${whitespaceRatio} is below recommended 0.35`)
        suggestions.push('建议将留白比例微调至 0.35 以上以增强呼吸感。')
      }
    }
  }

  // 5. Cheap AI rainbow neon gradients & heavy shadow stacking
  const rainbowGradientCount = countRainbowGradients(cssText)
  if (rainbowGradientCount > 0) {
    const penalty = Math.min(30, rainbowGradientCount * 15)
    score -= penalty
    violations.push(`ai-rainbow-gradient: detected ${rainbowGradientCount} high-saturation purple/cyan or multi-hue gradient(s)`)
    suggestions.push('避免高频紫蓝青霓虹渐变，改用单色相明暗过渡或克制的材质底纹。')
  }

  const shadowStats = countBoxShadowStats(cssText, opts.boxShadowCount)
  if (shadowStats.heavyStacked > 0) {
    const penalty = Math.min(10, shadowStats.heavyStacked * 5)
    score -= penalty
    warnings.push(`heavy-shadow-stack: found ${shadowStats.heavyStacked} multi-layer box-shadow rule(s) (3+ layers)`)
    suggestions.push('合并多余投影层，优先用单层柔和阴影或 1px 细边框区隔层级。')
  } else if (shadowStats.total > 6) {
    score -= 5
    warnings.push(`excessive-shadows: found ${shadowStats.total} non-none box-shadow declarations`)
  }

  score = Math.round(clamp(score, 0, 100))
  const passed = violations.length === 0 && score >= 60

  return {
    passed,
    score,
    violations,
    warnings,
    suggestions,
    metrics: {
      highSatAccentCount,
      highSatAccents,
      bareLinearCount: linearStats.count,
      whitelistedLinearCount: linearStats.whitelisted,
      backdropBlurCount,
      whitespaceRatio,
      rainbowGradientCount,
      boxShadowCount: shadowStats.total,
      heavyShadowStackCount: shadowStats.heavyStacked,
    },
  }
}
