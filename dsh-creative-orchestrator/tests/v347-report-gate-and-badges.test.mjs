import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizeCliRunEntry } from '../lib/cli-run-tracker.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '../..')
const CLI_PATH = resolve(REPO_ROOT, 'dsh-creative-orchestrator/bin/dsh-studio.mjs')
const GOLDEN_SPEC_PATH = resolve(REPO_ROOT, 'examples/golden-reel/reel-spec.json')

function runCli(args, { cwd = REPO_ROOT } = {}) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 10000,
  })
}

function makeTempDir() {
  return mkdtempSync(join(tmpdir(), 'dsh-v347-'))
}

test('v347 normalizeCliRunEntry defaults antiPptGate to unverified and validates shape', () => {
  const fresh = normalizeCliRunEntry({ id: 'run-1', status: 'running' }, { isNew: true })
  assert.deepEqual(fresh.antiPptGate, {
    status: 'unverified',
    passed: null,
    score: null,
    violations: [],
    warnings: [],
  })

  const passed = normalizeCliRunEntry({
    id: 'run-2',
    antiPptGate: { status: 'passed', passed: true, score: 140, violations: [], warnings: ['w1'] },
  }, { isNew: true })
  assert.equal(passed.antiPptGate.status, 'passed')
  assert.equal(passed.antiPptGate.score, 100)
  assert.deepEqual(passed.antiPptGate.warnings, ['w1'])

  assert.throws(() => normalizeCliRunEntry({ id: 'run-3', antiPptGate: 'passed' }, { isNew: true }))
})

test('v347 report-run persists unverified, passed, and failed antiPptGate and enforces --strict-gate', () => {
  const dr = makeTempDir()
  try {
    // No gate metrics => honest unverified
    const unv = runCli(['report-run', '--dataRoot', dr, '--id', 'r-unv', '--status', 'completed-dryrun'])
    assert.equal(unv.status, 0, unv.stderr || unv.stdout)
    const unvJson = JSON.parse(unv.stdout)
    assert.equal(unvJson.antiPptGate.status, 'unverified')
    assert.equal(unvJson.run.antiPptGate.status, 'unverified')

    // Unverified with --strict-gate => exit 2
    const unvStrict = runCli(['report-run', '--dataRoot', dr, '--id', 'r-unv-strict', '--strict-gate'])
    assert.equal(unvStrict.status, 2)
    assert.equal(JSON.parse(unvStrict.stdout).ok, false)

    // Golden spec => passed 100
    const okRes = runCli(['report-run', '--dataRoot', dr, '--id', 'r-ok', '--spec', GOLDEN_SPEC_PATH, '--strict-gate'])
    assert.equal(okRes.status, 0, okRes.stderr || okRes.stdout)
    const okJson = JSON.parse(okRes.stdout)
    assert.equal(okJson.ok, true)
    assert.equal(okJson.antiPptGate.status, 'passed')
    assert.equal(okJson.antiPptGate.score, 100)
    assert.equal(okJson.run.antiPptGate.status, 'passed')

    // PPT failing metrics => failed + exit 2 under --strict-gate
    const badRes = runCli([
      'report-run',
      '--dataRoot', dr,
      '--id', 'r-bad',
      '--duration', '16',
      '--shots', '2',
      '--maxStaticHold', '3.5',
      '--realAssets', '0',
      '--strict-gate',
    ])
    assert.equal(badRes.status, 2)
    const badJson = JSON.parse(badRes.stdout)
    assert.equal(badJson.ok, false)
    assert.equal(badJson.antiPptGate.status, 'failed')
    assert.equal(badJson.run.antiPptGate.status, 'failed')
    assert.ok(badJson.antiPptGate.violations.length >= 4)
  } finally {
    rmSync(dr, { recursive: true, force: true })
  }
})

test('v347 report-run warns when reporting colab without valid colab.endpoint', () => {
  const dr = makeTempDir()
  writeFileSync(join(dr, 'studio-config.json'), JSON.stringify({
    colab: { enabled: true, endpoint: 'ftp://bad.example.com' },
    rules: { colabRemoteDefault: true },
  }), 'utf8')
  try {
    const res = runCli(['report-run', '--dataRoot', dr, '--id', 'r-colab-bad', '--target', 'colab'])
    assert.equal(res.status, 0, res.stderr || res.stdout)
    const json = JSON.parse(res.stdout)
    assert.ok(Array.isArray(json.warnings) && json.warnings.some(w => w.includes('colab.endpoint')))
  } finally {
    rmSync(dr, { recursive: true, force: true })
  }
})

test('v347 render fails closed on corrupt studio-config.json and invalid colab.endpoint protocol', () => {
  const drCorrupt = makeTempDir()
  writeFileSync(join(drCorrupt, 'studio-config.json'), '{not-valid-json', 'utf8')
  const drBadProto = makeTempDir()
  writeFileSync(join(drBadProto, 'studio-config.json'), JSON.stringify({
    colab: { enabled: true, endpoint: 'javascript:alert(1)' },
    rules: { colabRemoteDefault: true },
  }), 'utf8')
  try {
    const corruptBlocked = runCli([
      'render', '--dataRoot', drCorrupt, '--target', 'local',
      '--html', join(drCorrupt, 'missing.html'), '--out', join(drCorrupt, 'out.mp4'),
    ])
    assert.equal(corruptBlocked.status, 1)
    assert.ok(corruptBlocked.stderr.includes('studio-config.json 损坏'))

    const protoBlocked = runCli([
      'render', '--dataRoot', drBadProto, '--target', 'local',
      '--html', join(drBadProto, 'missing.html'), '--out', join(drBadProto, 'out.mp4'),
    ])
    assert.equal(protoBlocked.status, 1)
    assert.ok(protoBlocked.stderr.includes('colab.endpoint 非法'))

    const protoBypassed = runCli([
      'render', '--dataRoot', drBadProto, '--target', 'local', '--allow-local-fallback',
      '--html', join(drBadProto, 'missing.html'), '--out', join(drBadProto, 'out.mp4'),
    ])
    assert.equal(protoBypassed.status, 1)
    assert.equal(protoBypassed.stderr.includes('colab.endpoint 非法'), false)
    assert.ok(protoBypassed.stderr.includes('ENOENT') || protoBypassed.stderr.includes('missing.html'))
  } finally {
    rmSync(drCorrupt, { recursive: true, force: true })
    rmSync(drBadProto, { recursive: true, force: true })
  }
})

test('v347 production-dashboard renderRunReceiptBadges shows anti-PPT gate badges and mirrors stay byte-identical', () => {
  const pairs = [
    ['ui/preset-showcase.html', 'dsh-creative-orchestrator/ui/preset-showcase.html'],
    ['ui/production-dashboard.html', 'dsh-creative-orchestrator/ui/production-dashboard.html'],
  ]
  for (const [a, b] of pairs) {
    const bufA = readFileSync(resolve(REPO_ROOT, a))
    const bufB = readFileSync(resolve(REPO_ROOT, b))
    assert.equal(Buffer.compare(bufA, bufB), 0, `${a} and ${b} diverged`)
    assert.doesNotMatch(bufA.toString('utf8'), /https?:\/\/(cdn\.|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com)/i)
  }
  const dash = readFileSync(resolve(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.ok(dash.includes('r.antiPptGate'))
  assert.ok(dash.includes('闸门:'))
  assert.ok(dash.includes('未过闸门'))
  assert.ok(dash.includes('闸门未核验'))
})
