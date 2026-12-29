import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  applyOverridesLayer,
  diffManualOverrides,
  sanitizeOverrides,
} from '../lib/overrides-layer.js'
import {
  computeRgbaFrameHash,
  verifyDoubleRenderDeterminism,
  verifyStageDeterminism,
} from '../lib/frame-determinism-check.js'
import { analyzeStagePace } from '../lib/pace-review.js'
import { runReelPipeline } from '../lib/reel-pipeline.js'
import { buildScaffoldStageHtml, listShowcaseRecipes } from '../lib/stage-scaffold.js'

const __TEST_DIR = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(__TEST_DIR, '..')
const CLI_BIN = join(PKG_ROOT, 'bin', 'dsh-studio.mjs')

test('v3.0.71 new modules include clear third-party reference notice headers', () => {
  const specs = [
    { file: 'lib/overrides-layer.js', project: 'Cinetic', author: 'Leonxlnx' },
    { file: 'lib/frame-determinism-check.js', project: 'OpenFilm', author: 'OpenFilm' },
    { file: 'lib/pace-review.js', project: 'Cinetic', author: 'Leonxlnx' },
  ]
  for (const s of specs) {
    const src = readFileSync(join(PKG_ROOT, s.file), 'utf8')
    const head = src.slice(0, 600)
    assert.match(head, /Third-party Reference Notice/i, `${s.file} missing notice header`)
    assert.ok(head.includes(s.project), `${s.file} missing project name`)
    assert.ok(head.includes(s.author), `${s.file} missing author`)
    assert.match(head, /\bMIT\b/, `${s.file} missing MIT license reference`)
    assert.match(head, /2026-12-29/, `${s.file} missing date 2026-12-29`)
  }
})

test('v3.0.71 overrides-layer blocks prototype pollution, strips unknown keys, and preserves manual tweaks across regeneration', () => {
  const rawMalicious = JSON.parse(
    '{"durationSec":12,"camera":{"fov":42,"__proto__":{"polluted":true}},"__proto__":{"evil":1},"constructor":{"x":2},"prototype":{"y":3},"unknownKey":"drop","fps":null}'
  )
  const sanitized = sanitizeOverrides(rawMalicious)
  assert.equal(({}).polluted, undefined)
  assert.equal(({}).evil, undefined)
  assert.ok(sanitized.protectedFields.includes('__proto__'))
  assert.ok(sanitized.protectedFields.includes('constructor'))
  assert.ok(sanitized.protectedFields.includes('prototype'))
  assert.ok(sanitized.protectedFields.includes('camera.__proto__'))
  assert.ok(sanitized.ignoredKeys.includes('unknownKey'))
  assert.equal(sanitized.overrides.fps, null, 'explicit null override is preserved')

  // NaN / Infinity stripped cleanly
  const nonFinite = sanitizeOverrides({ durationSec: Number.NaN, width: Infinity, height: 720 })
  assert.equal(nonFinite.overrides.durationSec, undefined)
  assert.equal(nonFinite.overrides.width, undefined)
  assert.equal(nonFinite.overrides.height, 720)

  // Manual overrides survive Agent rewriting generatedSpec
  const genV1 = { durationSec: 8, fps: 30, camera: { fov: 50, tilt: 0 }, tags: ['a', 'b'] }
  const edited = { durationSec: 12, fps: 30, camera: { fov: 35, tilt: 0 }, tags: ['hero'] }
  const manual = diffManualOverrides(genV1, edited)
  assert.deepEqual(manual, { durationSec: 12, camera: { fov: 35 }, tags: ['hero'] })

  const genV2 = { durationSec: 6, fps: 60, camera: { fov: 65, tilt: 12 }, tags: ['agent'] }
  const merged = applyOverridesLayer(genV2, manual)
  assert.equal(merged.spec.durationSec, 12, 'manual durationSec preserved')
  assert.equal(merged.spec.fps, 60, 'unoverridden fps updated from Agent v2')
  assert.equal(merged.spec.camera.fov, 35, 'manual nested camera.fov preserved')
  assert.equal(merged.spec.camera.tilt, 12, 'unoverridden nested camera.tilt updated from Agent v2')
  assert.deepEqual(merged.spec.tags, ['hero'], 'manual array override replaces generated array')
  assert.ok(merged.appliedKeys.includes('durationSec'))
  assert.ok(merged.appliedKeys.includes('camera.fov'))
  assert.ok(merged.appliedKeys.includes('tags'))
})

test('v3.0.71 produce-reel wires overrides before stage build and records appliedOverrides via CLI and API', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v371-ov-'))
  try {
    const recipes = listShowcaseRecipes()
    assert.ok(recipes.length >= 1)
    const presetId = recipes[0].id

    const res = await runReelPipeline({
      preset: presetId,
      durationSec: 6,
      fps: 30,
      overrides: { durationSec: 10, fps: 60, unknownField: 'ignored' },
      dryRun: true,
      allowedRoot: tmp,
      outDir: 'dry-out',
    })
    assert.equal(res.summary.durationSec, 10)
    assert.equal(res.summary.fps, 60)
    assert.ok(res.appliedOverrides.includes('durationSec'))
    assert.ok(res.appliedOverrides.includes('fps'))
    assert.ok(res.ignoredOverrides.includes('unknownField'))

    const ovFile = join(tmp, 'overrides.json')
    writeFileSync(ovFile, JSON.stringify({ durationSec: 9, fourthWall: true }), 'utf8')
    const cliOut = execFileSync(process.execPath, [
      CLI_BIN, 'produce-reel',
      '--preset', presetId,
      '--duration', '5',
      '--overrides', ovFile,
      '--dry-run',
      '--allowed-root', tmp,
      '--out-dir', 'cli-out',
    ], { encoding: 'utf8' })
    const parsed = JSON.parse(cliOut)
    assert.equal(parsed.summary.durationSec, 9)
    assert.equal(parsed.summary.fourthWall, true)
    assert.ok(parsed.appliedOverrides.includes('durationSec'))
    assert.ok(parsed.appliedOverrides.includes('fourthWall'))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.71 frame-determinism-check enforces RGBA SHA-256 and strict PASS/FAIL/INCONCLUSIVE states', () => {
  const f0 = Buffer.from([255, 0, 0, 255, 0, 255, 0, 255])
  const f1 = Buffer.from([0, 0, 255, 255, 10, 20, 30, 255])
  const f1Modified = Buffer.from([0, 0, 254, 255, 10, 20, 30, 255])

  const h0 = computeRgbaFrameHash(f0)
  const h1 = computeRgbaFrameHash(f1)
  assert.match(h0, /^[0-9a-f]{64}$/)
  assert.notEqual(h0, h1)
  assert.equal(h0, computeRgbaFrameHash(new Uint8ClampedArray(f0)))

  // PASS
  const pass = verifyDoubleRenderDeterminism({
    assetsReady: true,
    timedOut: false,
    timestamps: [0, 1.5],
    framesA: [f0, f1],
    framesB: [Buffer.from(f0), Buffer.from(f1)],
  })
  assert.equal(pass.status, 'PASS')
  assert.equal(pass.deterministic, true)
  assert.deepEqual(pass.mismatchedTimestamps, [])

  // FAIL
  const fail = verifyDoubleRenderDeterminism({
    assetsReady: true,
    timedOut: false,
    timestamps: [0, 1.5],
    framesA: [f0, f1],
    framesB: [Buffer.from(f0), f1Modified],
  })
  assert.equal(fail.status, 'FAIL')
  assert.equal(fail.deterministic, false)
  assert.deepEqual(fail.mismatchedTimestamps, [1.5])

  // INCONCLUSIVE: assets not ready
  const incAssets = verifyDoubleRenderDeterminism({
    assetsReady: false,
    timedOut: false,
    timestamps: [0, 1.5],
    framesA: [f0, f1],
    framesB: [f0, f1],
  })
  assert.equal(incAssets.status, 'INCONCLUSIVE')
  assert.equal(incAssets.deterministic, null)

  // INCONCLUSIVE: timed out
  const incTimeout = verifyDoubleRenderDeterminism({
    assetsReady: true,
    timedOut: true,
    timestamps: [0, 1.5],
    framesA: [f0, f1],
    framesB: [f0, f1],
  })
  assert.equal(incTimeout.status, 'INCONCLUSIVE')
  assert.equal(incTimeout.deterministic, null)

  // INCONCLUSIVE: missing frame
  const incMissing = verifyDoubleRenderDeterminism({
    assetsReady: true,
    timedOut: false,
    timestamps: [0, 1.5, 3.0],
    framesA: [f0, f1],
    framesB: [f0, f1, f0],
  })
  assert.equal(incMissing.status, 'INCONCLUSIVE')
  assert.equal(incMissing.deterministic, null)

  // Stage VM double-render check: deterministic scaffold HTML -> PASS
  const recipes = listShowcaseRecipes()
  const detHtml = buildScaffoldStageHtml(recipes[0], { durationSec: 6 })
  const stagePass = verifyStageDeterminism(detHtml, { timestamps: [0, 1.2, 3.0, 5.0] })
  assert.equal(stagePass.status, 'PASS')
  assert.equal(stagePass.checkedFrames, 4)

  // Non-deterministic stage (Math.random drift) -> FAIL
  const badHtml = '<html><body><script>let n=0; window.renderFrame = function(t){ n++; return { t, r: Math.random(), n }; };</script></body></html>'
  const stageFail = verifyStageDeterminism(badHtml, { timestamps: [0, 1.0] })
  // Isolated VMs both start n=0, wait Math.random() differs across passes
  assert.equal(stageFail.status, 'FAIL')
  assert.ok(stageFail.mismatchedTimestamps.length > 0)
})

test('v3.0.71 pace-review outputs accurate pace.json and CLI pace-review subcommand works', () => {
  const samples = [
    { t: 0.0, energy: 0.03, shot: 'a' },
    { t: 1.0, energy: 0.04, shot: 'a' },
    { t: 2.0, energy: 0.02, shot: 'a' },
    { t: 3.0, energy: 0.05, shot: 'a' },
    { t: 4.0, energy: 0.85, shot: 'b', isCut: true },
    { t: 5.0, energy: 0.92, shot: 'c', isCut: true },
    { t: 6.0, energy: 0.45, shot: 'd', isCut: true },
    { t: 7.0, energy: 0.40, shot: 'd' },
  ]
  const pace = analyzeStagePace(samples, { durationSec: 8, windowSec: 2, deadThreshold: 0.08 })
  assert.equal(pace.durationSec, 8)
  assert.equal(pace.windowSec, 2)
  assert.equal(pace.cutCount, 3)
  assert.equal(pace.cutDensityPerMin, 22.5)
  assert.equal(pace.quietestWindow.startSec, 0)
  assert.equal(pace.quietestWindow.endSec, 2)
  assert.equal(pace.busiestWindow.startSec, 4)
  assert.equal(pace.busiestWindow.endSec, 6)
  assert.equal(pace.deadStretches.length, 1)
  assert.equal(pace.deadStretches[0].startSec, 0)
  assert.equal(pace.deadStretches[0].endSec, 4)
  assert.equal(pace.verdict, 'DRAGGING')

  // CLI pace-review -> writes pace.json
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v371-pace-'))
  try {
    const outFile = join(tmp, 'pace.json')
    const recipes = listShowcaseRecipes()
    const raw = execFileSync(process.execPath, [
      CLI_BIN, 'pace-review',
      '--preset', recipes[0].id,
      '--duration', '6',
      '--window', '2',
      '--out', outFile,
    ], { encoding: 'utf8' })
    const res = JSON.parse(raw)
    assert.equal(res.ok, true)
    assert.equal(res.outPath, outFile)
    const disk = JSON.parse(readFileSync(outFile, 'utf8'))
    assert.equal(disk.durationSec, 6)
    assert.ok(Array.isArray(disk.energyCurve))
    assert.ok(disk.quietestWindow)
    assert.ok(disk.busiestWindow)
    assert.ok(typeof disk.verdict === 'string')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
