#!/usr/bin/env node
/**
 * Static `innerHTML` Security Audit Script (`v3.0.48`).
 *
 * Scans `dsh-creative-orchestrator/ui/*.html` for `.innerHTML =` / `+=` assignments
 * and classifies each site honestly:
 *   - `cleared`       : resets element (`= ''` or `= ""`)
 *   - `escaped-hint`  : contains escape helper hints (`esc(`, `escapeHtml(`, `escapeAttr(`, `safeText(`, `sanitize`)
 *   - `needs-review`  : no obvious escaping helper on that assignment line/expression (manual review required)
 *
 * Note: static regex heuristic cannot guarantee zero XSS risk.
 *
 * Usage:
 *   node scripts/audit-innerhtml.mjs [--json]
 */

import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '..')
const UI_DIR = resolve(REPO_ROOT, 'dsh-creative-orchestrator/ui')
const asJson = process.argv.includes('--json')

const ASSIGN_RE = /\.innerHTML\s*(\+?=)\s*(.*)$/
const CLEAR_RE = /^(['"`])\s*\1\s*;?\s*$/
const ESC_HINT_RE = /\b(esc|escapeHtml|escapeAttr|safeText|sanitize[A-Za-z0-9_]*)\s*\(/

const files = readdirSync(UI_DIR)
  .filter(name => name.endsWith('.html'))
  .sort()

const findings = []
const byFile = {}

for (const name of files) {
  const fullPath = join(UI_DIR, name)
  const lines = readFileSync(fullPath, 'utf8').split(/\r?\n/)
  const fileStats = { total: 0, cleared: 0, escapedHint: 0, needsReview: 0 }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const m = line.match(ASSIGN_RE)
    if (!m) continue

    const op = m[1]
    const rhs = m[2].trim()
    let level = 'needs-review'

    if (op === '=' && CLEAR_RE.test(rhs)) {
      level = 'cleared'
      fileStats.cleared++
    } else {
      // Inspect current line plus up to 2 continuation lines for escaping helpers
      const context = lines.slice(i, Math.min(lines.length, i + 3)).join(' ')
      if (ESC_HINT_RE.test(context)) {
        level = 'escaped-hint'
        fileStats.escapedHint++
      } else {
        level = 'needs-review'
        fileStats.needsReview++
      }
    }

    fileStats.total++
    findings.push({
      file: `dsh-creative-orchestrator/ui/${name}`,
      line: i + 1,
      operator: op,
      level,
      snippet: line.trim().slice(0, 140),
    })
  }

  byFile[`dsh-creative-orchestrator/ui/${name}`] = fileStats
}

const summary = {
  filesScanned: files.length,
  total: findings.length,
  cleared: findings.filter(f => f.level === 'cleared').length,
  escapedHint: findings.filter(f => f.level === 'escaped-hint').length,
  needsReview: findings.filter(f => f.level === 'needs-review').length,
  byFile,
  note: '静态扫描仅提供分级提示，escaped-hint 不等同于绝对无 XSS 风险；needs-review 需人工复核。',
}

if (asJson) {
  console.log(JSON.stringify({ summary, findings }, null, 2))
} else {
  console.log(`[audit-innerhtml] scanned ${summary.filesScanned} HTML file(s): total=${summary.total} (cleared=${summary.cleared}, escaped-hint=${summary.escapedHint}, needs-review=${summary.needsReview})`)
  for (const [file, st] of Object.entries(byFile)) {
    console.log(`  ${file}: total=${st.total} (cleared=${st.cleared}, escaped-hint=${st.escapedHint}, needs-review=${st.needsReview})`)
  }
  const reviewItems = findings.filter(f => f.level === 'needs-review')
  if (reviewItems.length > 0) {
    console.log('\n[needs-review lines]')
    for (const item of reviewItems) {
      console.log(`  ${item.file}:${item.line}  ${item.snippet}`)
    }
  }
  console.log(`\nNote: ${summary.note}`)
}
