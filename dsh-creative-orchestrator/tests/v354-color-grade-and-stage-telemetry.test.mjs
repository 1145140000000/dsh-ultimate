import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  COLOR_GRADE_PROFILES,
  resolveColorGradeProfile,
  evaluateColorGradeState,
  buildInlineColorGradeScript,
} from '../lib/color-grade-curve.js'
import { auditStageMotionTelemetry } from '../lib/stage-motion-telemetry.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

const execFileAsync = promisify(execFile)
const __dirname = dirname(fileURLToPath(import.meta.url))
const CLI_PATH = resolve(__dirname, '../bin/dsh-studio.mjs')

test('color-grade-curve: drop vs breather phrase separation and safe clamping', () => {
  const drop = evaluateColorGradeState(3.6, {
    profile: 'zoom-through-hero',
    beatState: { section: 'drop', kick: 0.9 },
    opticalState: { flash: 0.5, smear: 0.4 },
  })
  const breather = evaluateColorGradeState(6.0, {
    profile: 'zoom-through-hero',
    beatState: { section: 'breather', kick: 0 },
    opticalState: { flash: 0, smear: 0 },
  })
  assert.ok(drop.contrast > breather.contrast, `drop.contrast (${drop.contrast}) should exceed breather.contrast (${breather.contrast})`)
  assert.ok(drop.exposure > breather.exposure, `drop.exposure (${drop.exposure}) should exceed breather.exposure (${breather.exposure})`)
  assert.ok(drop.saturate > breather.saturate)
  assert.ok(drop.grainOpacity > breather.grainOpacity)
  assert.match(drop.cssFilter, /^brightness\([\d.]+\) contrast\([\d.]+\) saturate\([\d.]+\) hue-rotate\([-\d.]+deg\)$/)

  const extreme = evaluateColorGradeState(Infinity, {
    profile: '__proto__',
    beatState: { section: 'drop', kick: Infinity },
    opticalState: { flash: NaN, smear: -Infinity },
  })
  assert.ok(Number.isFinite(extreme.exposure) && extreme.exposure >= 0.75 && extreme.exposure <= 1.35)
  assert.ok(Number.isFinite(extreme.contrast) && extreme.contrast >= 0.8 && extreme.contrast <= 1.45)
  assert.ok(Number.isFinite(extreme.saturate) && extreme.saturate >= 0.5 && extreme.saturate <= 1.5)
  assert.ok(Number.isFinite(extreme.grainOpacity) && extreme.grainOpacity >= 0 && extreme.grainOpacity <= 0.25)
  assert.ok(Number.isFinite(extreme.tintAlpha) && extreme.tintAlpha >= 0 && extreme.tintAlpha <= 0.3)
})

test('color-grade-curve: prototype key guard and inline script escaping', () => {
  for (const key of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'unknown-profile']) {
    const p = resolveColorGradeProfile(key)
    assert.equal(p.id, 'kinetic-whip-cut')
  }
  assert.ok(Object.keys(COLOR_GRADE_PROFILES).length === 3)
  const script = buildInlineColorGradeScript({ profile: 'organic-parallax-drift' })
  assert.ok(script.includes('window.__DSH_GRADE__'))
  assert.ok(!script.includes('</script>'))
})

test('stage-motion-telemetry: samples real window.renderFrame(t) from buildScaffoldStageHtml', () => {
  const recipes = listShowcaseRecipes()
  assert.ok(recipes.length > 0)
  const html = buildScaffoldStageHtml(recipes[0], {
    durationSec: 8,
    motionProfile: 'zoom-through-hero',
    layers: {
      bg: './assets/bg.png',
      hero: './assets/hero.png',
    },
  })
  assert.ok(html.includes('id="gradeOverlay"'))
  assert.ok(html.includes('window.__DSH_GRADE__'))

  const res = auditStageMotionTelemetry(html, { fps: 10, durationSec: 8 })
  assert.equal(res.telemetry.sampledFrames, 81)
  assert.ok(res.telemetry.staticFrameRatio < 0.05, `expected staticFrameRatio < 0.05, got ${res.telemetry.staticFrameRatio}`)
  assert.ok(res.telemetry.heroPathArcLen > 0, `expected heroPathArcLen > 0, got ${res.telemetry.heroPathArcLen}`)
  assert.ok(res.telemetry.maskTransitionsObserved >= 1, `expected maskTransitionsObserved >= 1, got ${res.telemetry.maskTransitionsObserved}`)
  assert.ok(res.telemetry.beatEnergySpread > 0, `expected beatEnergySpread > 0, got ${res.telemetry.beatEnergySpread}`)
  assert.ok(res.telemetry.gradeContrastSpread > 0, `expected gradeContrastSpread > 0, got ${res.telemetry.gradeContrastSpread}`)
  assert.equal(res.telemetry.boundLayerCount, 2)
  assert.equal(res.telemetry.hasMicroDrift, true)
  assert.equal(res.telemetry.hasVelocityHandoff, true)
  assert.equal(res.passed, true)
  assert.equal(res.score, 100)
})

test('stage-motion-telemetry: rejects HTML missing script or renderFrame', () => {
  assert.throws(() => auditStageMotionTelemetry('<html><body></body></html>'), /inline <script>/)
  assert.throws(() => auditStageMotionTelemetry('<script>var x = 1;</script>'), /renderFrame/)
})

test('dsh-studio audit-stage CLI passes with bound layers, exits 2 without real assets, exits 1 on invalid preset', async () => {
  const recipes = listShowcaseRecipes()
  const preset = recipes[0].id

  const { stdout } = await execFileAsync(process.execPath, [
    CLI_PATH,
    'audit-stage',
    '--preset', preset,
    '--motion-profile', 'zoom-through-hero',
    '--duration', '8',
    '--fps', '10',
    '--layers', JSON.stringify({ bg: './assets/bg.png', hero: './assets/hero.png' }),
  ], { timeout: 10000 })
  const data = JSON.parse(stdout)
  assert.equal(data.ok, true)
  assert.equal(data.passed, true)
  assert.equal(data.score, 100)
  assert.equal(data.preset, preset)
  assert.equal(data.motionProfile, 'zoom-through-hero')
  assert.equal(data.telemetry.sampledFrames, 81)
  assert.ok(data.telemetry.staticFrameRatio < 0.05)
  assert.ok(data.telemetry.gradeContrastSpread > 0)
  assert.ok(data.telemetry.maskTransitionsObserved >= 1)

  await assert.rejects(
    execFileAsync(process.execPath, [
      CLI_PATH,
      'audit-stage',
      '--preset', preset,
      '--motion-profile', 'zoom-through-hero',
      '--duration', '8',
      '--fps', '10',
    ], { timeout: 10000 }),
    (err) => {
      if (err.code !== 2) return false
      const parsed = JSON.parse(err.stdout)
      return parsed.passed === false && parsed.score === 80 && parsed.telemetry.boundLayerCount === 0
    }
  )

  await assert.rejects(
    execFileAsync(process.execPath, [CLI_PATH, 'audit-stage', '--preset', 'does-not-exist'], { timeout: 5000 }),
    (err) => err.code === 1
  )
})
