import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  sha256Canonical,
  buildProductionManifest,
  verifyProductionManifest,
} from '../lib/production-manifest.js'
import { runReelPipeline } from '../lib/reel-pipeline.js'
import { listShowcaseRecipes } from '../lib/stage-scaffold.js'

const __TEST_DIR = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(__TEST_DIR, '..')
const CLI_BIN = join(PKG_ROOT, 'bin', 'dsh-studio.mjs')

const GREEN_GATES = {
  antiPptGate: { status: 'passed', passed: true, score: 94, violations: [] },
  tasteGate: { status: 'passed', passed: true, score: 91, violations: [] },
  determinism: { status: 'PASS', deterministic: true, checkedFrames: 5 },
}

const GOOD_PROBE = {
  available: true,
  width: 1280,
  height: 720,
  fps: 30,
  durationSec: 8,
  hasVideo: true,
  hasAudio: true,
}

const GOOD_EXPECTED = {
  width: 1280,
  height: 720,
  fps: 30,
  durationSec: 8,
  requireAudio: true,
}

test('v3.0.73 sha256Canonical is key-order independent, type-distinct, and prototype-safe', () => {
  assert.equal(
    sha256Canonical({ a: 1, b: { y: 2, x: 3 } }),
    sha256Canonical({ b: { x: 3, y: 2 }, a: 1 }),
  )
  assert.notEqual(sha256Canonical(1), sha256Canonical('1'))
  assert.notEqual(sha256Canonical({ a: NaN }), sha256Canonical({ a: null }))
  const polluted = JSON.parse('{"a":1,"__proto__":{"evil":true},"constructor":{"bad":1}}')
  const clean = { a: 1 }
  assert.equal(sha256Canonical(polluted), sha256Canonical(clean))
  assert.equal(({}).evil, undefined)
})

test('v3.0.73 buildProductionManifest & verifyProductionManifest enforce COMMITTED, PENDING, STALE, and INVALID states', () => {
  const stageHtml = '<html><body><script>window.renderFrame=function(t){return{t};};</script></body></html>'
  const config = { preset: 'demo', durationSec: 8, fps: 30, width: 1280, height: 720 }
  const capturePlan = { fps: 30, totalFrames: 240 }
  const telemetry = { sampledFrames: 20, staticFrameRatio: 0 }
  const mp4Buf = Buffer.from('FAKE_MP4_BYTES_FOR_HASH_TEST_V373')

  // 1. All green -> COMMITTED
  const m = buildProductionManifest({
    stageHtml,
    config,
    capturePlan,
    telemetry,
    ...GREEN_GATES,
    mp4Bytes: mp4Buf,
    mp4Probe: GOOD_PROBE,
    expected: GOOD_EXPECTED,
  })
  assert.equal(m.status, 'COMMITTED')
  const vOk = verifyProductionManifest(m, {
    stageHtml,
    config,
    capturePlan,
    mp4BytesOrPath: mp4Buf,
    mp4Probe: GOOD_PROBE,
    expected: GOOD_EXPECTED,
  })
  assert.equal(vOk.status, 'COMMITTED')
  assert.equal(vOk.committed, true)
  assert.deepEqual(vOk.reasons, [])

  // 2. Missing MP4 -> PENDING
  const mNoMp4 = buildProductionManifest({ stageHtml, config, capturePlan, telemetry, ...GREEN_GATES })
  assert.equal(mNoMp4.status, 'PENDING')
  assert.equal(verifyProductionManifest(mNoMp4, { stageHtml, config, capturePlan }).committed, false)

  // 3. determinism INCONCLUSIVE -> PENDING (never COMMITTED)
  const mInc = buildProductionManifest({
    stageHtml,
    config,
    capturePlan,
    telemetry,
    antiPptGate: GREEN_GATES.antiPptGate,
    tasteGate: GREEN_GATES.tasteGate,
    determinism: { status: 'INCONCLUSIVE', deterministic: null, checkedFrames: 0 },
    mp4Bytes: mp4Buf,
    mp4Probe: GOOD_PROBE,
    expected: GOOD_EXPECTED,
  })
  assert.equal(mInc.status, 'PENDING')
  assert.equal(verifyProductionManifest(mInc, { stageHtml, config, capturePlan, mp4BytesOrPath: mp4Buf }).status, 'PENDING')

  // 4. 1-byte change in stageHtml -> STALE
  const vStaleStage = verifyProductionManifest(m, {
    stageHtml: stageHtml + ' ',
    config,
    capturePlan,
    mp4BytesOrPath: mp4Buf,
  })
  assert.equal(vStaleStage.status, 'STALE')
  assert.equal(vStaleStage.checks.stageMatch, false)

  // 5. 1-field change in config -> STALE
  const vStaleCfg = verifyProductionManifest(m, {
    stageHtml,
    config: { ...config, fps: 60 },
    capturePlan,
    mp4BytesOrPath: mp4Buf,
  })
  assert.equal(vStaleCfg.status, 'STALE')
  assert.equal(vStaleCfg.checks.configMatch, false)

  // 6. capturePlan change -> STALE
  const vStalePlan = verifyProductionManifest(m, {
    stageHtml,
    config,
    capturePlan: { ...capturePlan, totalFrames: 241 },
    mp4BytesOrPath: mp4Buf,
  })
  assert.equal(vStalePlan.status, 'STALE')
  assert.equal(vStalePlan.checks.capturePlanMatch, false)

  // 7. Manual tampering with gate passed/score -> INVALID
  const tampered = structuredClone(m)
  tampered.gates.antiPptGate.score = 100
  const vTampered = verifyProductionManifest(tampered, { stageHtml, config, capturePlan, mp4BytesOrPath: mp4Buf })
  assert.equal(vTampered.status, 'INVALID')
  assert.equal(vTampered.checks.digestValid, false)

  // 8. MP4 hash mismatch -> INVALID
  const vBadMp4 = verifyProductionManifest(m, {
    stageHtml,
    config,
    capturePlan,
    mp4BytesOrPath: Buffer.from('DIFFERENT_MP4_BYTES'),
  })
  assert.equal(vBadMp4.status, 'INVALID')
  assert.equal(vBadMp4.checks.artifactMatch, false)

  // 9. Probe failures: missing audio / wrong fps / truncated duration -> INVALID
  const vNoAudio = verifyProductionManifest(m, {
    stageHtml,
    config,
    capturePlan,
    mp4BytesOrPath: mp4Buf,
    mp4Probe: { ...GOOD_PROBE, hasAudio: false },
    expected: GOOD_EXPECTED,
  })
  assert.equal(vNoAudio.status, 'INVALID')
  assert.ok(vNoAudio.reasons.some((r) => /audio/i.test(r)))

  const vBadFps = verifyProductionManifest(m, {
    stageHtml,
    config,
    capturePlan,
    mp4BytesOrPath: mp4Buf,
    mp4Probe: { ...GOOD_PROBE, fps: 24 },
    expected: GOOD_EXPECTED,
  })
  assert.equal(vBadFps.status, 'INVALID')
  assert.ok(vBadFps.reasons.some((r) => /fps/i.test(r)))

  const vShort = verifyProductionManifest(m, {
    stageHtml,
    config,
    capturePlan,
    mp4BytesOrPath: mp4Buf,
    mp4Probe: { ...GOOD_PROBE, durationSec: 3.2 },
    expected: GOOD_EXPECTED,
  })
  assert.equal(vShort.status, 'INVALID')
  assert.ok(vShort.reasons.some((r) => /duration/i.test(r)))
})

test('v3.0.73 runReelPipeline writes production-manifest.json and verify-manifest CLI enforces --strict exit code 2', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v373-'))
  try {
    const recipes = listShowcaseRecipes()
    const res = await runReelPipeline({
      preset: recipes[0].id,
      durationSec: 6,
      fps: 30,
      allowedRoot: tmp,
      outDir: 'reel-out',
      dataRoot: join(tmp, 'data'),
    })
    assert.ok(res.manifestPath)
    assert.equal(res.manifest.status, 'PENDING', 'must not claim COMMITTED without rendered MP4')
    const diskManifest = JSON.parse(readFileSync(res.manifestPath, 'utf8'))
    assert.equal(diskManifest.manifestDigest, res.manifest.manifestDigest)

    // verify-manifest non-strict returns JSON with status PENDING
    const outOk = execFileSync(process.execPath, [
      CLI_BIN, 'verify-manifest',
      '--manifest', res.manifestPath,
      '--stage', res.stageHtmlPath,
    ], { encoding: 'utf8' })
    assert.equal(JSON.parse(outOk).status, 'PENDING')

    // verify-manifest --strict returns exit code 2 when not COMMITTED
    const strictRun = spawnSync(process.execPath, [
      CLI_BIN, 'verify-manifest',
      '--manifest', res.manifestPath,
      '--stage', res.stageHtmlPath,
      '--strict',
    ], { encoding: 'utf8' })
    assert.equal(strictRun.status, 2)

    // Modifying stage.html by 1 byte -> STALE
    writeFileSync(res.stageHtmlPath, readFileSync(res.stageHtmlPath, 'utf8') + '\n', 'utf8')
    const staleRun = spawnSync(process.execPath, [
      CLI_BIN, 'verify-manifest',
      '--manifest', res.manifestPath,
      '--stage', res.stageHtmlPath,
      '--strict',
    ], { encoding: 'utf8' })
    assert.equal(staleRun.status, 2)
    assert.equal(JSON.parse(staleRun.stdout).status, 'STALE')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
