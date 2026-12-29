import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ALLOWED_MOTION_PROFILES,
  assertValidMotionProfile,
  planLinkedShotChain,
  evaluateOpticalAccent,
  evaluateKineticTextReveal,
} from '../lib/motion-choreographer.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '../..')
const CLI_PATH = resolve(REPO_ROOT, 'dsh-creative-orchestrator/bin/dsh-studio.mjs')

test('v350 planLinkedShotChain alternates transitions, preserves duration, and enforces momentum continuity', () => {
  const chain = planLinkedShotChain({ shots: 6, durationSec: 9, bpm: 128, profileId: 'kinetic-whip-cut' })
  assert.equal(chain.shotCount, 6)
  assert.equal(chain.cutTimes.length, 5)

  const sumDur = chain.shots.reduce((acc, s) => acc + s.durationSec, 0)
  assert.ok(Math.abs(sumDur - 9) < 0.01, `expected sum 9, got ${sumDur}`)

  for (let i = 0; i < chain.shots.length; i++) {
    const s = chain.shots[i]
    assert.ok(s.microDriftAmp > 0)
    assert.ok(s.incomingVelocity > 0)
    assert.ok(s.outgoingVelocity > 0)
    if (i > 0 && s.exitTransition && chain.shots[i - 1].exitTransition) {
      assert.notEqual(s.exitTransition, chain.shots[i - 1].exitTransition, 'consecutive shots should alternate transitions')
    }
  }

  assert.throws(() => assertValidMotionProfile('toString'))
  assert.throws(() => assertValidMotionProfile('constructor'))
  assert.throws(() => assertValidMotionProfile('__proto__'))
  assert.throws(() => planLinkedShotChain({ profileId: 'nonexistent-profile' }))
  assert.deepEqual([...ALLOWED_MOTION_PROFILES].sort(), ['kinetic-whip-cut', 'organic-parallax-drift', 'zoom-through-hero'])
})

test('v350 evaluateOpticalAccent stays strictly in [0, 1] and peaks at cut boundaries', () => {
  const cut = 2.0
  const atCut = evaluateOpticalAccent(cut, [cut], 128, 'kinetic-whip-cut')
  const midShot = evaluateOpticalAccent(1.0, [cut], 128, 'kinetic-whip-cut')
  const bad = evaluateOpticalAccent(NaN, [Infinity, -Infinity], 0, 'toString')

  assert.ok(atCut.flash > midShot.flash, 'flash should peak at cut time')
  assert.ok(atCut.smear > midShot.smear, 'smear should peak at cut time')
  for (const obj of [atCut, midShot, bad]) {
    for (const k of ['flash', 'smear', 'chromaSplit', 'vignettePulse']) {
      assert.equal(Number.isFinite(obj[k]), true)
      assert.ok(obj[k] >= 0 && obj[k] <= 1, `${k}=${obj[k]} out of [0,1]`)
    }
  }
})

test('v350 evaluateKineticTextReveal produces staggered finite motion states', () => {
  const res = evaluateKineticTextReveal(0.18, 0.0, 4, 0.08, 'zoom-through-hero')
  assert.equal(res.count, 4)
  assert.equal(res.items.length, 4)
  assert.ok(res.items[0].localU > res.items[2].localU)
  assert.ok(res.items[0].opacity >= res.items[3].opacity)

  const safe = evaluateKineticTextReveal(NaN, Infinity, 2, -5, 'constructor')
  assert.equal(safe.items.length, 2)
  assert.equal(Number.isFinite(safe.items[0].yOffset), true)
})

test('v350 stage-scaffold inline script parses cleanly and renderFrame updates across shots', () => {
  const recipe = listShowcaseRecipes()[0]
  const html = buildScaffoldStageHtml(recipe, {
    title: 'CHOREO DEMO LIVE',
    durationSec: 8,
    motionProfile: 'zoom-through-hero',
  })
  assert.ok(html.includes('window.__DSH_CHOREO__'))
  assert.ok(html.includes('optical-flash'))
  assert.ok(html.includes('k-word'))

  const m = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(m, 'expected inline script block')
  const scriptCode = m[1]

  // Syntax & runtime check inside minimal mock DOM
  const makeEl = () => ({ style: {}, textContent: '' })
  const wordEls = [makeEl(), makeEl(), makeEl()]
  const elements = {
    gridBg: makeEl(),
    card: makeEl(),
    orbitRing: makeEl(),
    progressBar: makeEl(),
    opticalFlash: makeEl(),
    opticalVignette: makeEl(),
    opticalChroma: makeEl(),
    shotHud: makeEl(),
  }
  const fakeWindow = {}
  const fakeDocument = {
    getElementById: (id) => elements[id] || null,
    querySelectorAll: (sel) => (sel === '.k-word' ? wordEls : []),
  }

  const fn = new Function('window', 'document', scriptCode)
  fn(fakeWindow, fakeDocument)
  assert.equal(typeof fakeWindow.renderFrame, 'function')

  const f0 = fakeWindow.renderFrame(0.05)
  const f1 = fakeWindow.renderFrame(3.2)
  const f2 = fakeWindow.renderFrame(6.8)
  assert.equal(f0.motionProfile, 'zoom-through-hero')
  assert.ok(f2.shotIndex > f0.shotIndex, `expected shotIndex to advance (${f0.shotIndex} -> ${f2.shotIndex})`)
  assert.ok(f1.optical && Number.isFinite(f1.optical.vignettePulse))
  assert.notEqual(elements.shotHud.textContent, '')
  assert.equal(f0.continuity.hasMicroDrift, true)
  assert.equal(f0.continuity.hasVelocityHandoff, true)
})

test('v350 dsh-studio scaffold-stage supports valid --motion-profile and rejects invalid/prototype values', () => {
  const dr = mkdtempSync(join(tmpdir(), 'dsh-v350-'))
  try {
    const listRun = spawnSync(process.execPath, [CLI_PATH, 'scaffold-stage', '--list'], { cwd: REPO_ROOT, encoding: 'utf8' })
    assert.equal(listRun.status, 0)
    const presetId = JSON.parse(listRun.stdout).presets[0].id
    const outHtml = join(dr, 'stage.html')

    const okRun = spawnSync(process.execPath, [
      CLI_PATH, 'scaffold-stage',
      '--dataRoot', dr,
      '--preset', presetId,
      '--motion-profile', 'zoom-through-hero',
      '--allowedRoot', dr,
      '--out', outHtml,
    ], { cwd: REPO_ROOT, encoding: 'utf8' })
    assert.equal(okRun.status, 0, okRun.stderr || okRun.stdout)
    const okJson = JSON.parse(okRun.stdout)
    assert.equal(okJson.motionProfile, 'zoom-through-hero')
    assert.ok(readFileSync(outHtml, 'utf8').includes('"motionProfile":"zoom-through-hero"'))

    const badRun = spawnSync(process.execPath, [
      CLI_PATH, 'scaffold-stage',
      '--dataRoot', dr,
      '--preset', presetId,
      '--motion-profile', 'toString',
      '--allowedRoot', dr,
      '--out', outHtml,
    ], { cwd: REPO_ROOT, encoding: 'utf8' })
    assert.equal(badRun.status, 1)
    assert.ok(badRun.stderr.includes('invalid motionProfile'))
  } finally {
    rmSync(dr, { recursive: true, force: true })
  }
})
