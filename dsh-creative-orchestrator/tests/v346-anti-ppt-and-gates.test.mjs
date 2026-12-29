import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { evaluateAntiPptGate } from '../lib/anti-ppt-gate.js'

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

function makeTempConfigDir(configObj) {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-v346-'))
  writeFileSync(join(dir, 'studio-config.json'), JSON.stringify(configObj, null, 2), 'utf8')
  return dir
}

test('v346 evaluateAntiPptGate validates golden spec and flags PPT violations honestly', () => {
  const goldenSpec = JSON.parse(readFileSync(GOLDEN_SPEC_PATH, 'utf8'))
  const okRes = evaluateAntiPptGate(goldenSpec)
  assert.equal(okRes.passed, true)
  assert.equal(okRes.score, 100)
  assert.equal(okRes.violations.length, 0)
  assert.equal(okRes.warnings.length, 0)
  assert.ok(okRes.metrics.avgShotSec <= 1.5)

  const badRes = evaluateAntiPptGate({
    durationSec: 20,
    shots: 4,
    usedPresets: [],
    usedTransitions: [],
    realAssetCount: 0,
    maxStaticHoldSec: 4.0,
    artTextEnabled: true,
    artTextUsed: false,
  })
  assert.equal(badRes.passed, false)
  assert.ok(badRes.score < 30)
  assert.ok(badRes.violations.some(v => v.includes('3.0s')))
  assert.ok(badRes.violations.some(v => v.includes('2.5s')))
  assert.ok(badRes.violations.some(v => v.includes('0 预设复用')))
  assert.ok(badRes.violations.some(v => v.includes('0 转场复用')))
  assert.ok(badRes.violations.some(v => v.includes('realAssetCount = 0')))
  assert.ok(badRes.warnings.some(w => w.includes('autoArtText')))

  const invalidRes = evaluateAntiPptGate(null)
  assert.equal(invalidRes.passed, false)
  assert.equal(invalidRes.score, 0)
})

test('v346 audit-reel CLI passes golden blueprint spec and blocks failing PPT specs', () => {
  const okRun = runCli(['audit-reel', '--spec', GOLDEN_SPEC_PATH, '--strict'])
  assert.equal(okRun.status, 0, okRun.stderr || okRun.stdout)
  const okJson = JSON.parse(okRun.stdout)
  assert.equal(okJson.ok, true)
  assert.equal(okJson.passed, true)
  assert.equal(okJson.score, 100)

  const badRun = runCli([
    'audit-reel',
    '--duration', '16',
    '--shots', '2',
    '--maxStaticHold', '3.5',
    '--realAssets', '0',
  ])
  assert.equal(badRun.status, 2)
  const badJson = JSON.parse(badRun.stdout)
  assert.equal(badJson.passed, false)
  assert.ok(badJson.violations.length >= 4)
})

test('v346 audit-reel reads studio-config autoArtText and warns honestly under --strict', () => {
  const dr = makeTempConfigDir({
    colab: { enabled: false, endpoint: '' },
    rules: { autoArtText: true, colabRemoteDefault: false },
  })
  try {
    const res = runCli([
      'audit-reel',
      '--dataRoot', dr,
      '--duration', '8',
      '--shots', '6',
      '--presets', 'apple-obsidian-hero',
      '--transitions', 'ae-whip-pan',
      '--realAssets', '2',
      '--maxStaticHold', '1.0',
      '--artTextUsed', 'false',
      '--strict',
    ])
    assert.equal(res.status, 2)
    const json = JSON.parse(res.stdout)
    assert.equal(json.passed, true)
    assert.equal(json.ok, false)
    assert.equal(json.metrics.artTextEnabled, true)
    assert.equal(json.switchState.artTextEnabled, true)
    assert.ok(json.warnings.some(w => w.includes('autoArtText')))
  } finally {
    rmSync(dr, { recursive: true, force: true })
  }
})

test('v346 render enforces Colab routing gate when endpoint missing unless --allow-local-fallback is set', () => {
  const dr = makeTempConfigDir({
    colab: { enabled: true, endpoint: '' },
    rules: { colabRemoteDefault: true, autoArtText: false },
  })
  try {
    const blocked = runCli([
      'render',
      '--dataRoot', dr,
      '--target', 'local',
      '--html', join(dr, 'missing.html'),
      '--out', join(dr, 'out.mp4'),
    ])
    assert.equal(blocked.status, 1)
    assert.ok(blocked.stderr.includes('colab.endpoint'))
    assert.ok(blocked.stderr.includes('--allow-local-fallback'))

    const bypassed = runCli([
      'render',
      '--dataRoot', dr,
      '--target', 'local',
      '--allow-local-fallback',
      '--html', join(dr, 'missing.html'),
      '--out', join(dr, 'out.mp4'),
    ])
    assert.equal(bypassed.status, 1)
    assert.equal(bypassed.stderr.includes('colab.endpoint'), false)
    assert.ok(bypassed.stderr.includes('ENOENT') || bypassed.stderr.includes('missing.html'))
  } finally {
    rmSync(dr, { recursive: true, force: true })
  }
})

test('v346 scaffold-stage receipt reflects autoArtText honestly from studio-config', () => {
  const dr = makeTempConfigDir({
    colab: { enabled: false, endpoint: '' },
    rules: { autoArtText: true, colabRemoteDefault: false },
  })
  try {
    const listRun = runCli(['scaffold-stage', '--list'])
    assert.equal(listRun.status, 0)
    const listJson = JSON.parse(listRun.stdout)
    assert.ok(listJson.presets.length > 0)
    const firstPreset = listJson.presets[0].id

    const outPath = join(dr, 'stage.html')
    const run = runCli([
      'scaffold-stage',
      '--dataRoot', dr,
      '--preset', firstPreset,
      '--allowedRoot', dr,
      '--out', outPath,
    ])
    assert.equal(run.status, 0, run.stderr || run.stdout)
    const json = JSON.parse(run.stdout)
    assert.equal(json.artTextEnabled, true)
    assert.ok(Array.isArray(json.warnings) && json.warnings.some(w => w.includes('autoArtText')))
  } finally {
    rmSync(dr, { recursive: true, force: true })
  }
})

test('v346 dual HTML mirrors stay byte-identical with zero external CDN dependencies', () => {
  const pairs = [
    ['ui/preset-showcase.html', 'dsh-creative-orchestrator/ui/preset-showcase.html'],
    ['ui/production-dashboard.html', 'dsh-creative-orchestrator/ui/production-dashboard.html'],
  ]
  for (const [a, b] of pairs) {
    const bufA = readFileSync(resolve(REPO_ROOT, a))
    const bufB = readFileSync(resolve(REPO_ROOT, b))
    assert.equal(Buffer.compare(bufA, bufB), 0, `${a} and ${b} diverged`)
    const text = bufA.toString('utf8')
    assert.doesNotMatch(text, /https?:\/\/(cdn\.|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com)/i)
  }
})
