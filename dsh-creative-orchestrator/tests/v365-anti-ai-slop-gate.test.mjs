import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { evaluateAntiAiSlopGate } from '../lib/anti-ai-slop-gate.js'
import { auditStageMotionTelemetry } from '../lib/stage-motion-telemetry.js'
import { buildScaffoldStageHtml, listShowcaseRecipes } from '../lib/stage-scaffold.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const CLI_PATH = resolve(__dirname, '../bin/dsh-studio.mjs')

test('v3.0.65 anti-ai-slop-gate passes clean restrained stage with single accent and cubic-bezier', () => {
  const cleanHtml = `<!DOCTYPE html>
<html>
<head>
<style>
  body { background: #0f172a; color: #f8fafc; }
  .card {
    border: 1px solid #38bdf8;
    transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
    backdrop-filter: blur(8px);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.24);
  }
  .orbit-ring { animation: spin 6s linear infinite; }
</style>
</head>
<body><div class="card">Clean</div></body>
</html>`

  const res = evaluateAntiAiSlopGate({ html: cleanHtml, whitespaceRatio: 0.42 })
  assert.equal(res.passed, true)
  assert.ok(res.score >= 95, `expected score >= 95, got ${res.score}`)
  assert.equal(res.violations.length, 0)
  assert.equal(res.metrics.highSatAccentCount, 1)
  assert.equal(res.metrics.bareLinearCount, 0)
  assert.equal(res.metrics.whitelistedLinearCount, 1)
  assert.equal(res.metrics.backdropBlurCount, 1)
  assert.equal(res.metrics.rainbowGradientCount, 0)
})

test('v3.0.65 anti-ai-slop-gate penalizes multi-accent, bare linear, glassmorphism stacking, rainbow gradient, and heavy shadows', () => {
  const sloppyHtml = `<!DOCTYPE html>
<html>
<head>
<style>
  .hero {
    color: #ef4444;
    border-color: #22c55e;
    outline-color: #eab308;
    background: linear-gradient(135deg, #7c3aed, #06b6d4);
    transition: all 0.4s linear;
    backdrop-filter: blur(12px);
    box-shadow: 0 0 12px #7c3aed, 0 0 24px #06b6d4, 0 8px 32px rgba(0,0,0,0.4);
  }
  .panel-a { backdrop-filter: blur(10px); }
  .panel-b { backdrop-filter: blur(14px); }
  .panel-c { animation: fadeMove 1s linear; }
</style>
</head>
<body><div class="hero">Slop</div></body>
</html>`

  const res = evaluateAntiAiSlopGate({ html: sloppyHtml, whitespaceRatio: 0.2 })
  assert.equal(res.passed, false)
  assert.ok(res.score < 50, `expected honest low score < 50, got ${res.score}`)
  assert.ok(res.violations.some(v => v.startsWith('too-many-accents:')))
  assert.ok(res.violations.some(v => v.startsWith('bare-linear-easing:')))
  assert.ok(res.violations.some(v => v.startsWith('glassmorphism-overuse:')))
  assert.ok(res.violations.some(v => v.startsWith('low-whitespace:')))
  assert.ok(res.violations.some(v => v.startsWith('ai-rainbow-gradient:')))
  assert.ok(res.warnings.some(w => w.startsWith('heavy-shadow-stack:')))
  assert.ok(res.suggestions.length >= 4)
})

test('v3.0.65 anti-ai-slop-gate handles allow-linear whitelist, tight whitespace warning, and NaN/Infinity/prototype guards', () => {
  const css = `
    .badge { transition: opacity 0.3s linear; /* allow-linear */ }
    .meter { transition: width 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
  `
  const rWarn = evaluateAntiAiSlopGate({ css, whitespaceRatio: 0.32 })
  assert.equal(rWarn.passed, true)
  assert.equal(rWarn.metrics.bareLinearCount, 0)
  assert.equal(rWarn.metrics.whitelistedLinearCount, 1)
  assert.ok(rWarn.warnings.some(w => w.startsWith('tight-whitespace:')))

  const rBad = evaluateAntiAiSlopGate({
    css,
    accentColors: ['__proto__', 'constructor', 'prototype', '#38bdf8'],
    whitespaceRatio: Number.NaN,
    transitionTimings: ['__proto__', 'cubic-bezier(0.2,0.8,0.2,1)'],
    boxShadowCount: Number.POSITIVE_INFINITY,
  })
  assert.equal(Number.isFinite(rBad.score), true)
  assert.equal(rBad.metrics.highSatAccentCount, 1)
  assert.equal(rBad.metrics.whitespaceRatio, null)
  assert.ok(rBad.warnings.some(w => w.startsWith('invalid-whitespace-ratio:')))
})

test('v3.0.65 auditStageMotionTelemetry and dsh-studio audit-stage CLI attach tasteGate', () => {
  const recipes = listShowcaseRecipes()
  const recipe = recipes[0]
  const html = buildScaffoldStageHtml(recipe, { durationSec: 4 })
  const res = auditStageMotionTelemetry(html, { fps: 6, durationSec: 4 })

  assert.ok(res.tasteGate, 'expected tasteGate object in telemetry result')
  assert.equal(typeof res.tasteGate.passed, 'boolean')
  assert.equal(typeof res.tasteGate.score, 'number')
  assert.ok(Array.isArray(res.tasteGate.violations))
  assert.ok(Array.isArray(res.tasteGate.warnings))
  assert.ok(Array.isArray(res.tasteGate.suggestions))
  assert.equal(res.passed, res.gate.passed)

  // Verify CLI output includes tasteGate (exits 2 without bound assets per anti-ppt-gate)
  let out = ''
  try {
    out = execFileSync('node', [CLI_PATH, 'audit-stage', '--preset', recipe.id, '--duration', '4', '--fps', '6'], {
      encoding: 'utf8',
      timeout: 15000,
    })
  } catch (err) {
    assert.equal(err.status, 2)
    out = String(err.stdout || '')
  }
  const parsed = JSON.parse(out)
  assert.ok(parsed.tasteGate, 'CLI JSON output must include tasteGate')
  assert.equal(typeof parsed.tasteGate.score, 'number')

  // Verify --strict fails (exit 2) when stage HTML violates anti-ai-slop-gate
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v365-'))
  try {
    const slopStage = html.replace(
      '</style>',
      '.slop1 { backdrop-filter: blur(10px); } .slop2 { backdrop-filter: blur(12px); } .slop3 { backdrop-filter: blur(14px); transition: all 0.3s linear; background: linear-gradient(90deg, #7c3aed, #06b6d4); }\n</style>'
    )
    const stagePath = join(tmp, 'slop-stage.html')
    writeFileSync(stagePath, slopStage, 'utf8')

    let exitCode = 0
    let stdout = ''
    try {
      stdout = execFileSync('node', [CLI_PATH, 'audit-stage', '--html', stagePath, '--strict', '--duration', '4', '--fps', '6'], {
        encoding: 'utf8',
        timeout: 15000,
      })
    } catch (err) {
      exitCode = err.status
      stdout = String(err.stdout || '')
    }
    assert.equal(exitCode, 2, 'strict audit-stage must exit 2 when tasteGate has violations')
    const parsedSlop = JSON.parse(stdout)
    assert.equal(parsedSlop.ok, false)
    assert.ok(parsedSlop.tasteGate.violations.length >= 2)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
