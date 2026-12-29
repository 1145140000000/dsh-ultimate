import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizeCliRunEntry, sanitizeTasteGate } from '../lib/cli-run-tracker.js'
import { buildScaffoldStageHtml, listShowcaseRecipes } from '../lib/stage-scaffold.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '../..')
const CLI_PATH = resolve(__dirname, '../bin/dsh-studio.mjs')

test('v3.0.66 sanitizeTasteGate handles 3 states honestly and never fakes passed=true', () => {
  const u1 = sanitizeTasteGate(null)
  assert.deepEqual(u1, { status: 'unverified', passed: null, score: null, violations: [], warnings: [] })

  const u2 = sanitizeTasteGate({ status: 'unverified', passed: true, score: 100 })
  assert.equal(u2.status, 'unverified')
  assert.equal(u2.passed, null)
  assert.equal(u2.score, null)

  const u3 = sanitizeTasteGate({})
  assert.equal(u3.status, 'unverified')

  const p = sanitizeTasteGate({ passed: true, score: 94.6, warnings: ['tight-whitespace: 0.32'] })
  assert.equal(p.status, 'passed')
  assert.equal(p.passed, true)
  assert.equal(p.score, 95)
  assert.deepEqual(p.warnings, ['tight-whitespace: 0.32'])

  // Clamping & honest fail when violations exist even if caller sends passed=true
  const f = sanitizeTasteGate({ passed: true, score: 130, violations: ['bare-linear-easing: 1'] })
  assert.equal(f.status, 'failed')
  assert.equal(f.passed, false)
  assert.equal(f.score, 100)
  assert.deepEqual(f.violations, ['bare-linear-easing: 1'])

  const fLow = sanitizeTasteGate({ passed: true, score: 45, violations: [] })
  assert.equal(fLow.status, 'failed')
  assert.equal(fLow.passed, false)
  assert.equal(fLow.score, 45)

  // normalizeCliRunEntry defaults tasteGate to unverified on new entry
  const entry = normalizeCliRunEntry({ id: 'test-run-v366' }, { isNew: true })
  assert.equal(entry.tasteGate.status, 'unverified')
  assert.equal(entry.tasteGate.passed, null)
  assert.equal(entry.tasteGate.score, null)
})

test('v3.0.66 report-run --stage persists tasteGate and --strict-taste exits 2 on violations', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v366-'))
  try {
    const recipe = listShowcaseRecipes()[0]
    const cleanHtml = buildScaffoldStageHtml(recipe, { durationSec: 4 })
    const cleanPath = join(tmp, 'clean.html')
    const dataRoot = join(tmp, 'data')
    writeFileSync(cleanPath, cleanHtml, 'utf8')

    const outClean = execFileSync('node', [
      CLI_PATH, 'report-run',
      '--id', 'run-clean-v366',
      '--command', 'scaffold-render',
      '--status', 'completed',
      '--percent', '100',
      '--dataRoot', dataRoot,
      '--stage', cleanPath,
    ], { encoding: 'utf8', timeout: 15000 })
    const parsedClean = JSON.parse(outClean)
    assert.ok(parsedClean.tasteGate, 'report-run must return tasteGate')
    assert.equal(parsedClean.run.tasteGate.status, parsedClean.tasteGate.status)
    assert.equal(typeof parsedClean.run.tasteGate.score, 'number')

    const slopHtml = cleanHtml.replace(
      '</style>',
      '.s1 { backdrop-filter: blur(8px); } .s2 { backdrop-filter: blur(10px); } .s3 { backdrop-filter: blur(12px); transition: all 0.3s linear; background: linear-gradient(90deg, #7c3aed, #06b6d4); }\n</style>'
    )
    const slopPath = join(tmp, 'slop.html')
    writeFileSync(slopPath, slopHtml, 'utf8')

    let exitCode = 0
    let stdout = ''
    try {
      stdout = execFileSync('node', [
        CLI_PATH, 'report-run',
        '--id', 'run-slop-v366',
        '--command', 'scaffold-render',
        '--status', 'completed',
        '--percent', '100',
        '--dataRoot', dataRoot,
        '--stage', slopPath,
        '--strict-taste',
      ], { encoding: 'utf8', timeout: 15000 })
    } catch (err) {
      exitCode = err.status
      stdout = String(err.stdout || '')
    }
    assert.equal(exitCode, 2, '--strict-taste must exit 2 when tasteGate has violations')
    const parsedSlop = JSON.parse(stdout)
    assert.equal(parsedSlop.ok, false)
    assert.equal(parsedSlop.strictTaste, true)
    assert.equal(parsedSlop.run.tasteGate.status, 'failed')
    assert.ok(parsedSlop.run.tasteGate.violations.length >= 2)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.66 audit-stage --format summary renders concise Chinese scorecard', () => {
  const recipe = listShowcaseRecipes()[0]
  let out = ''
  try {
    out = execFileSync('node', [
      CLI_PATH, 'audit-stage',
      '--preset', recipe.id,
      '--duration', '4',
      '--fps', '6',
      '--format', 'summary',
    ], { encoding: 'utf8', timeout: 15000 })
  } catch (err) {
    assert.equal(err.status, 2)
    out = String(err.stdout || '')
  }
  assert.match(out, /DSH 舞台一屏评分卡/)
  assert.match(out, /antiPptGate/)
  assert.match(out, /tasteGate/)
  assert.match(out, /关键遥测/)
})

test('v3.0.66 production-dashboard.html includes tasteGate badges, zero CDN, byte-identical mirrors', () => {
  const a = readFileSync(join(ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html'), 'utf8')
  const b = readFileSync(join(ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(
    createHash('sha256').update(a).digest('hex'),
    createHash('sha256').update(b).digest('hex'),
    'production-dashboard.html mirrors must be byte-identical'
  )
  assert.match(a, /审美:/)
  assert.match(a, /AI味:/)
  assert.match(a, /审美未核验/)
  assert.doesNotMatch(a, /https?:\/\/(?:cdn\.|unpkg\.com|jsdelivr\.net|cdnjs\.)/i)
})
