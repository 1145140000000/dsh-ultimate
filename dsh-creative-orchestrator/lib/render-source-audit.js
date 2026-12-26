/**
 * Phase 54 — Hardened render-boundary source audit (`render-source-audit.js`).
 *
 * Scans actual HTML/GLSL/JS strings supplied to the renderer (not just model metadata).
 * Key Phase 54 fixes over Phase 53:
 * - Stops false-positiving on semi-transparent vignettes (`rgba(0,0,0,0.45)`) and
 *   legitimate dark volumetric/prism scenes.
 * - Catches near-black bypass hexes (`#000`..`#0a0a0a`) instead of only `#000`.
 * - Promotes anti-slop regressions (`heavy-gold-bevel-title`, `excessive-halftone-overlay`)
 *   to blocking (`severity: 'high'`) so Guided mode actually stops them.
 * - Remains honest: `assurance: 'source-heuristic-not-pixel-proof'` (pair with `frame-pixel-audit.js`).
 */

const VOLUMETRIC_LIGHT_CONTEXT_RE = /(volumetric|tyndall|丁达尔|god[- ]?ray|prism|棱镜|caustic|rim[- ]?light|光束|体积雾)/i

const RULES = [
  {
    id: 'pure-black-starfield',
    severity: 'high',
    skipIfContext: VOLUMETRIC_LIGHT_CONTEXT_RE,
    re: /(?:background(?:-color)?\s*:\s*(?:#0[0-9a-f]0[0-9a-f]0[0-9a-f]|#000|black)|vec3\s*\(\s*0(?:\.0[0-9]*)?\s*\)\s*;?)[\s\S]{0,1200}(?:starfield|stars?|粒子|星点)|(?:starfield|星点)[\s\S]{0,1200}(?:#000|#0[0-9a-f]0[0-9a-f]0[0-9a-f]|rgb\s*\(\s*[0-9]\s*,\s*[0-9]\s*,\s*[0-9])/i,
  },
  {
    id: 'heavy-gold-bevel-title',
    severity: 'high',
    re: /(?:gold|#(?:d4af37|ffd700|c9a227)|金色|土味金属)[\s\S]{0,400}(?:bevel|extrud|emboss|厚重|浮雕)|(?:bevel|extrud|emboss)[\s\S]{0,400}(?:gold|#(?:d4af37|ffd700|c9a227)|金色)/i,
  },
  {
    id: 'static-white-dot-overlay',
    severity: 'medium',
    re: /(?:white|#fff(?:fff)?|rgb\s*\(\s*255\s*,\s*255\s*,\s*255\s*\))[\s\S]{0,220}(?:dot|particle|point|星点|网点)/i,
  },
  {
    id: 'excessive-halftone-overlay',
    severity: 'high',
    re: /(?:halftone|网点|dot[- ]?screen)[\s\S]{0,360}(?:opacity\s*[:=]\s*(?:0\.[5-9]|1(?:\.0+)?)|mix-blend-mode\s*:\s*(?:multiply|screen))/i,
  },
  {
    id: 'opaque-full-frame-black-overlay',
    severity: 'high',
    skipIfContext: VOLUMETRIC_LIGHT_CONTEXT_RE,
    re: /(?:position\s*:\s*fixed|inset\s*:\s*0)[\s\S]{0,260}background(?:-color)?\s*:\s*(?:#000(?:000)?\b|#0[0-5]0[0-5]0[0-5]\b|black\b|rgb\(\s*[0-5]\s*,\s*[0-5]\s*,\s*[0-5]\s*\)|rgba\(\s*[0-5]\s*,\s*[0-5]\s*,\s*[0-5]\s*,\s*(?:0\.9[2-9]|1(?:\.0+)?)\s*\))/i,
  },
]

const SOURCE_KEYS = /^(html|htmlSource|shader|glsl|fragmentShader|vertexShader|source|code|document)$/i

function collect(value, path, out, depth = 0) {
  if (depth > 8 || value == null) return
  if (typeof value === 'string') {
    if (SOURCE_KEYS.test(path.split('.').at(-1) || '') || /<html|<canvas|<svg|void\s+main\s*\(|gl_FragColor|#version\s+300\s+es/i.test(value)) {
      out.push({ path, source: value.slice(0, 1_500_000) })
    }
    return
  }
  if (Array.isArray(value)) {
    value.slice(0, 100).forEach((v, i) => collect(v, `${path}[${i}]`, out, depth + 1))
    return
  }
  if (typeof value === 'object') {
    for (const [k, v] of Object.entries(value).slice(0, 200)) {
      collect(v, path ? `${path}.${k}` : k, out, depth + 1)
    }
  }
}

/**
 * Lexer-grade comment stripper shared across source audits.
 * Strips HTML `<!-- -->`, JS block and line comments while preserving
 * single-quoted, double-quoted, and template string literals (including `http://`).
 */
export function stripSourceComments(raw) {
  const s = String(raw || '')
  let out = ''
  let i = 0
  const n = s.length
  while (i < n) {
    const ch = s[i]
    const next = i + 1 < n ? s[i + 1] : ''
    // HTML comment <!-- ... -->
    if (ch === '<' && s.slice(i, i + 4) === '<!--') {
      const end = s.indexOf('-->', i + 4)
      i = end === -1 ? n : end + 3
      out += ' '
      continue
    }
    // Preserve quoted strings & template literals verbatim
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch
      out += ch
      i++
      while (i < n) {
        const c = s[i]
        out += c
        i++
        if (c === '\\' && i < n) {
          out += s[i]
          i++
        } else if (c === quote) {
          break
        }
      }
      continue
    }
    // JS block comment /* ... */
    if (ch === '/' && next === '*') {
      const end = s.indexOf('*/', i + 2)
      i = end === -1 ? n : end + 2
      out += ' '
      continue
    }
    // JS line comment // ...
    if (ch === '/' && next === '/') {
      const end = s.indexOf('\n', i + 2)
      i = end === -1 ? n : end
      out += ' '
      continue
    }
    out += ch
    i++
  }
  return out
}

export function auditRenderSources(...inputs) {
  const sources = []
  inputs.forEach((input, i) => collect(input, `input${i}`, sources))
  const findings = []
  for (const item of sources) {
    for (const rule of RULES) {
      if (rule.skipIfContext && rule.skipIfContext.test(stripSourceComments(item.source))) {
        if (rule.re.test(item.source)) {
          findings.push({
            ruleId: rule.id,
            severity: 'info',
            bypassed: true,
            reason: 'volumetric-light-context-declared',
            sourcePath: item.path,
            message: `Rule ${rule.id} bypassed due to volumetric/prism context keyword — verify pixel output manually.`,
          })
        }
        continue
      }
      if (rule.re.test(item.source)) {
        findings.push({
          ruleId: rule.id,
          severity: rule.severity,
          sourcePath: item.path,
          message: `Potential visual anti-pattern detected: ${rule.id}`,
        })
      }
    }
  }
  const unique = [...new Map(findings.map(x => [`${x.ruleId}:${x.sourcePath}`, x])).values()]
  return {
    ok: !unique.some(x => x.severity === 'high'),
    scannedSources: sources.length,
    findings: unique,
    assurance: 'source-heuristic-not-pixel-proof',
  }
}
