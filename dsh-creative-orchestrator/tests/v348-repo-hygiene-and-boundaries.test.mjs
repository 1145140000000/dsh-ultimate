import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '../..')
const CLI_PATH = resolve(REPO_ROOT, 'dsh-creative-orchestrator/bin/dsh-studio.mjs')
const GOLDEN_SPEC_PATH = resolve(REPO_ROOT, 'examples/golden-reel/reel-spec.json')

function runNode(scriptPath, args = []) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    timeout: 10000,
  })
}

test('v348 report-run backfills usedPresets and usedTransitions from --spec when flags omitted', () => {
  const dr = mkdtempSync(resolve(tmpdir(), 'dsh-v348-'))
  try {
    const res = runNode(CLI_PATH, [
      'report-run',
      '--dataRoot', dr,
      '--id', 'r-spec-backfill',
      '--status', 'completed-dryrun',
      '--spec', GOLDEN_SPEC_PATH,
      '--strict-gate',
    ])
    assert.equal(res.status, 0, res.stderr || res.stdout)
    const json = JSON.parse(res.stdout)
    assert.deepEqual(json.run.usedPresets, ['apple-obsidian-hero', 'glsl-black-hole', 'kinetic-os-tunnel'])
    assert.deepEqual(json.run.usedTransitions, ['ae-whip-pan', 'ae-zoom-blur', 'ae-luma-fade'])

    const override = runNode(CLI_PATH, [
      'report-run',
      '--dataRoot', dr,
      '--id', 'r-spec-override',
      '--spec', GOLDEN_SPEC_PATH,
      '--presets', 'custom-hero',
      '--transitions', 'custom-fade',
    ])
    assert.equal(override.status, 0, override.stderr || override.stdout)
    const oJson = JSON.parse(override.stdout)
    assert.deepEqual(oJson.run.usedPresets, ['custom-hero'])
    assert.deepEqual(oJson.run.usedTransitions, ['custom-fade'])
  } finally {
    rmSync(dr, { recursive: true, force: true })
  }
})

test('v348 sync-ui-mirrors.mjs --check confirms byte and SHA-256 parity', () => {
  const res = runNode(resolve(REPO_ROOT, 'scripts/sync-ui-mirrors.mjs'), ['--check'])
  assert.equal(res.status, 0, res.stderr || res.stdout)
  assert.ok(res.stdout.includes('[sync-ui-mirrors] OK:'))
  assert.ok(res.stdout.includes('production-dashboard.html'))
  assert.ok(res.stdout.includes('preset-showcase.html'))
})

test('v348 audit-innerhtml.mjs --json returns honest counts without faking zero risk', () => {
  const res = runNode(resolve(REPO_ROOT, 'scripts/audit-innerhtml.mjs'), ['--json'])
  assert.equal(res.status, 0, res.stderr || res.stdout)
  const parsed = JSON.parse(res.stdout)
  assert.ok(parsed.summary.filesScanned >= 2)
  assert.ok(parsed.summary.total > 0)
  assert.equal(
    parsed.summary.cleared + parsed.summary.escapedHint + parsed.summary.needsReview,
    parsed.summary.total,
  )
  assert.equal(parsed.findings.length, parsed.summary.total)
})

test('v348 architecture map and repo cleanup plan documents exist with required sections', () => {
  const archPath = resolve(REPO_ROOT, 'docs/ARCHITECTURE-MAP.md')
  const planPath = resolve(REPO_ROOT, 'docs/REPO-CLEANUP-PLAN.md')
  assert.equal(existsSync(archPath), true)
  assert.equal(existsSync(planPath), true)
  const arch = readFileSync(archPath, 'utf8')
  assert.ok(arch.includes('audio-analysis.js'))
  assert.ok(arch.includes('audio-analyzer.js'))
  assert.ok(arch.includes('video-timeline-renderer.js'))
  assert.ok(arch.includes('sequential-renderer.js'))
  const plan = readFileSync(planPath, 'utf8')
  assert.ok(plan.includes('package-lock-only'))
  assert.ok(plan.includes('git apply --check'))
})
