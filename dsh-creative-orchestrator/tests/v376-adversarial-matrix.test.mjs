import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { runReelPipeline } from '../lib/reel-pipeline.js'
import {
  buildProductionManifest,
  verifyProductionManifest,
  verifyCapturedKeyframes,
} from '../lib/production-manifest.js'
import { listShowcaseRecipes } from '../lib/stage-scaffold.js'

const GREEN_GATES = {
  antiPptGate: { status: 'passed', passed: true, score: 95, violations: [] },
  tasteGate: { status: 'passed', passed: true, score: 92, violations: [] },
  determinism: { status: 'PASS', deterministic: true, checkedFrames: 5 },
}

const STAGE_HTML = '<html><body><script>window.renderFrame=function(t){return{t};};</script></body></html>'
const BASE_CONFIG = { preset: 'demo', durationSec: 4, fps: 30, width: 1280, height: 720 }
const BASE_PLAN = { fps: 30, totalFrames: 120 }
const BASE_TELEMETRY = { sampledFrames: 20, staticFrameRatio: 0 }
const GOOD_PROBE = { available: true, width: 1280, height: 720, fps: 30, durationSec: 4.0, hasVideo: true, hasAudio: true }
const GOOD_EXPECTED = { width: 1280, height: 720, fps: 30, durationSec: 4.0, requireAudio: true }

test('v3.0.76 [1] dryRun and --strict gate block NEVER spawn the render subprocess (spy=0 + sentinel absent)', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v376-spawn-'))
  try {
    const sentinelPath = join(tmp, 'SENTINEL_EXECUTED.txt')
    const fakeCaptureScript = join(tmp, 'fake-capture.mjs')
    writeFileSync(
      fakeCaptureScript,
      `import { writeFileSync } from 'node:fs'; writeFileSync(${JSON.stringify(sentinelPath)}, 'RAN');`,
      'utf8',
    )

    const recipes = listShowcaseRecipes()
    let calls = 0
    const spyExec = () => {
      calls += 1
      throw new Error('execRunner MUST NOT be invoked!')
    }

    // Case A: dryRun: true + render: true
    const dryRes = await runReelPipeline({
      preset: recipes[0].id,
      durationSec: 4,
      fps: 30,
      dryRun: true,
      render: true,
      captureScript: fakeCaptureScript,
      execRunner: spyExec,
      allowedRoot: tmp,
      outDir: 'dry-out',
      dataRoot: join(tmp, 'data-dry'),
    })
    assert.equal(dryRes.rendered, false)
    assert.equal(calls, 0, 'spy execRunner must not be called in dryRun')
    assert.equal(existsSync(sentinelPath), false, 'sentinel script must not execute in dryRun')

    // Case B: strict: true + missing layers (gate fails) + render: true
    const strictRes = await runReelPipeline({
      preset: recipes[0].id,
      durationSec: 4,
      fps: 30,
      strict: true,
      dryRun: false,
      render: true,
      captureScript: fakeCaptureScript,
      execRunner: spyExec,
      allowedRoot: tmp,
      outDir: 'strict-out',
      dataRoot: join(tmp, 'data-strict'),
    })
    assert.equal(strictRes.rendered, false)
    assert.equal(strictRes.ok, false)
    assert.equal(strictRes.exitCode, 2)
    assert.equal(calls, 0, 'spy execRunner must not be called when strict gate fails')
    assert.equal(existsSync(sentinelPath), false, 'sentinel script must not execute when strict gate fails')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.76 [2] missing or 0-byte keyframes block COMMITTED verdict via verifyCapturedKeyframes + verifyProductionManifest', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v376-kf-'))
  try {
    const f1 = join(tmp, 'frame_00001.png')
    const f2 = join(tmp, 'frame_00002.png')
    const f3 = join(tmp, 'frame_00003.png')
    writeFileSync(f1, Buffer.from([137, 80, 78, 71, 1, 2, 3]))
    writeFileSync(f2, Buffer.alloc(0)) // 0-byte empty file!

    // Directory scan catches 0-byte frame & short count
    const dirCheck = verifyCapturedKeyframes(tmp, { expectedCount: 3 })
    assert.equal(dirCheck.ok, false)
    assert.equal(dirCheck.empty.length, 1)
    assert.ok(dirCheck.missing.length >= 1)

    // Explicit list catches missing f3 and 0-byte f2
    const listCheck = verifyCapturedKeyframes([f1, f2, f3], { expectedCount: 3 })
    assert.equal(listCheck.ok, false)
    assert.ok(listCheck.missing.includes(f3))
    assert.ok(listCheck.empty.includes(f2))

    // Valid frames pass
    writeFileSync(f2, Buffer.from([137, 80, 78, 71, 4, 5]))
    writeFileSync(f3, Buffer.from([137, 80, 78, 71, 6, 7]))
    const okCheck = verifyCapturedKeyframes(tmp, { expectedCount: 3 })
    assert.equal(okCheck.ok, true)
    assert.equal(okCheck.valid.length, 3)

    const mp4Buf = Buffer.from('GOOD_MP4_BYTES_FOR_KF_TEST')
    const m = buildProductionManifest({
      stageHtml: STAGE_HTML,
      config: BASE_CONFIG,
      capturePlan: BASE_PLAN,
      telemetry: BASE_TELEMETRY,
      ...GREEN_GATES,
      mp4Bytes: mp4Buf,
      mp4Probe: GOOD_PROBE,
      expected: GOOD_EXPECTED,
    })
    assert.equal(m.status, 'COMMITTED')

    // Failing keyframeCheck downgrades verification to INVALID (never COMMITTED)
    const vBadKf = verifyProductionManifest(m, {
      stageHtml: STAGE_HTML,
      config: BASE_CONFIG,
      capturePlan: BASE_PLAN,
      mp4BytesOrPath: mp4Buf,
      mp4Probe: GOOD_PROBE,
      expected: GOOD_EXPECTED,
      keyframeCheck: listCheck,
    })
    assert.equal(vBadKf.status, 'INVALID')
    assert.equal(vBadKf.committed, false)
    assert.equal(vBadKf.checks.keyframeCheckValid, false)
    assert.ok(vBadKf.reasons.some((r) => /keyframe/i.test(r)))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.76 [3] truncated MP4 is rejected both by short probe duration and by disk byte truncation', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v376-mp4-'))
  try {
    const mp4Path = join(tmp, 'render.mp4')
    const fullBytes = Buffer.from('0123456789'.repeat(20))
    writeFileSync(mp4Path, fullBytes)

    const m = buildProductionManifest({
      stageHtml: STAGE_HTML,
      config: BASE_CONFIG,
      capturePlan: BASE_PLAN,
      telemetry: BASE_TELEMETRY,
      ...GREEN_GATES,
      mp4Path,
      mp4Probe: GOOD_PROBE,
      expected: GOOD_EXPECTED,
    })
    assert.equal(m.status, 'COMMITTED')

    // Scenario A: probe.durationSec much shorter than expected (0.8s vs 4.0s)
    const vShortProbe = verifyProductionManifest(m, {
      stageHtml: STAGE_HTML,
      config: BASE_CONFIG,
      capturePlan: BASE_PLAN,
      mp4BytesOrPath: mp4Path,
      mp4Probe: { ...GOOD_PROBE, durationSec: 0.8 },
      expected: GOOD_EXPECTED,
    })
    assert.equal(vShortProbe.status, 'INVALID')
    assert.equal(vShortProbe.committed, false)
    assert.ok(vShortProbe.reasons.some((r) => /duration/i.test(r)))

    // Scenario B: disk MP4 truncated -> mp4Hash mismatch
    writeFileSync(mp4Path, fullBytes.subarray(0, 12))
    const vTruncDisk = verifyProductionManifest(m, {
      stageHtml: STAGE_HTML,
      config: BASE_CONFIG,
      capturePlan: BASE_PLAN,
      mp4BytesOrPath: mp4Path,
      mp4Probe: GOOD_PROBE,
      expected: GOOD_EXPECTED,
    })
    assert.equal(vTruncDisk.status, 'INVALID')
    assert.equal(vTruncDisk.committed, false)
    assert.equal(vTruncDisk.checks.artifactMatch, false)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.76 [4] manual tampering of status, gates, artifact hash, or manifestDigest is detected as INVALID', () => {
  const mp4Buf = Buffer.from('AUTHENTIC_MP4_BYTES')
  const pendingManifest = buildProductionManifest({
    stageHtml: STAGE_HTML,
    config: BASE_CONFIG,
    capturePlan: BASE_PLAN,
    telemetry: BASE_TELEMETRY,
    antiPptGate: { status: 'failed', passed: false, score: 40, violations: ['static'] },
    tasteGate: GREEN_GATES.tasteGate,
    determinism: GREEN_GATES.determinism,
    mp4Bytes: mp4Buf,
    mp4Probe: GOOD_PROBE,
    expected: GOOD_EXPECTED,
  })
  assert.equal(pendingManifest.status, 'PENDING')

  const cases = [
    ['flip status PENDING -> COMMITTED', (x) => { x.status = 'COMMITTED' }],
    ['flip antiPptGate.passed', (x) => { x.gates.antiPptGate.passed = true }],
    ['modify tasteGate.score', (x) => { x.gates.tasteGate.score = 100 }],
    ['replace artifact.mp4Hash', (x) => { x.artifact.mp4Hash = '0'.repeat(64) }],
    ['delete manifestDigest', (x) => { delete x.manifestDigest }],
  ]

  for (const [label, mutate] of cases) {
    const tampered = structuredClone(pendingManifest)
    mutate(tampered)
    const v = verifyProductionManifest(tampered, {
      stageHtml: STAGE_HTML,
      config: BASE_CONFIG,
      capturePlan: BASE_PLAN,
      mp4BytesOrPath: mp4Buf,
    })
    assert.equal(v.status, 'INVALID', `tamper case must be INVALID: ${label}`)
    assert.equal(v.committed, false, `tamper case must not be committed: ${label}`)
    assert.equal(v.checks.digestValid, false, `digestValid must be false: ${label}`)
    assert.ok(v.reasons.length > 0 && /manifestDigest/i.test(v.reasons[0]), `clear reason required: ${label}`)
  }
})
