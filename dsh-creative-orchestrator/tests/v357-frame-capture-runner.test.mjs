import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  resolveChromeExecutable,
  resolveFfmpegExecutable,
  validateCapturePlanFiles,
  buildCaptureExecutionSpec,
} from '../lib/frame-capture-runner.js'
import { buildRenderCapturePlan } from '../lib/render-capture-plan.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

const execFileAsync = promisify(execFile)
const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '../..')
const CLI_PATH = resolve(__dirname, '../bin/dsh-studio.mjs')
const SCRIPT_PATH = resolve(REPO_ROOT, 'scripts/capture-stage-frames.mjs')

test('frame-capture-runner: validates plan limits and blocks traversal/null-byte/flag injection', () => {
  const validPlan = buildRenderCapturePlan({ durationSec: 4, fps: 30, width: 1280, height: 720 })
  assert.equal(validateCapturePlanFiles(validPlan).totalFrames, 120)

  assert.throws(() => validateCapturePlanFiles({ ...validPlan, totalFrames: 0 }), /totalFrames/)
  assert.throws(() => validateCapturePlanFiles({ ...validPlan, totalFrames: 99999 }), /totalFrames/)
  assert.throws(() => validateCapturePlanFiles({ ...validPlan, fps: 0 }), /fps/)
  assert.throws(() => validateCapturePlanFiles({ ...validPlan, width: 10 }), /width/)
  assert.throws(() => validateCapturePlanFiles({ ...validPlan, height: 9999 }), /height/)

  const tmpDir = mkdtempSync(join(tmpdir(), 'dsh-v357-guard-'))
  try {
    assert.throws(
      () => buildCaptureExecutionSpec(validPlan, { allowedRoot: tmpDir, outDir: '../escape' }),
      /escapes allowedRoot/
    )
    assert.throws(
      () => buildCaptureExecutionSpec(validPlan, { allowedRoot: tmpDir, mp4Path: 'bad\0name.mp4' }),
      /control characters/
    )
    assert.throws(
      () => buildCaptureExecutionSpec(validPlan, { allowedRoot: tmpDir, outDir: '-flag-dir' }),
      /must not start with/
    )
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('frame-capture-runner: safe ffmpegArgs and honest executable probing', () => {
  const plan = buildRenderCapturePlan({ durationSec: 2, fps: 24, width: 1280, height: 720 })
  const spec = buildCaptureExecutionSpec(plan, { outDir: '/tmp/dsh-cap-test', mp4Path: '/tmp/dsh-cap-test/out.mp4', probeOnly: true })
  assert.equal(spec.captureMode, 'cpu-playwright')
  assert.equal(spec.usesGpu, false)
  assert.equal(spec.frameCountToCapture, spec.probeTimestamps.length)
  assert.ok(Array.isArray(spec.ffmpegArgs) && spec.ffmpegArgs.includes('-c:v'))
  assert.ok(!spec.ffmpegArgs.some((a) => /[\0\r\n;]/.test(a)))

  const chrome = resolveChromeExecutable()
  if (chrome !== null) assert.ok(existsSync(chrome), `returned chrome path must exist: ${chrome}`)
  const ffmpeg = resolveFfmpegExecutable()
  if (ffmpeg !== null) assert.ok(existsSync(ffmpeg), `returned ffmpeg path must exist: ${ffmpeg}`)
})

test('scripts/capture-stage-frames.mjs: --dry-run succeeds and --probe-only honestly exits 2 without Playwright', async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'dsh-v357-cli-'))
  try {
    const recipes = listShowcaseRecipes()
    const stagePath = join(tmpDir, 'stage.html')
    writeFileSync(stagePath, buildScaffoldStageHtml(recipes[0], { durationSec: 4, motionProfile: 'zoom-through-hero' }), 'utf8')

    const { stdout } = await execFileAsync(process.execPath, [
      SCRIPT_PATH,
      '--stage', stagePath,
      '--out-dir', join(tmpDir, 'frames'),
      '--mp4', join(tmpDir, 'out.mp4'),
      '--duration', '4',
      '--fps', '24',
      '--probe-only',
      '--dry-run',
    ], { timeout: 10000 })
    const dry = JSON.parse(stdout)
    assert.equal(dry.ok, true)
    assert.equal(dry.dryRun, true)
    assert.equal(dry.spec.probeOnly, true)
    assert.equal(dry.spec.totalFrames, 96)
    assert.equal(typeof dry.env.playwrightFound, 'boolean')
    assert.equal(typeof dry.env.chromeFound, 'boolean')
    assert.equal(typeof dry.env.ffmpegFound, 'boolean')
    assert.ok(Array.isArray(dry.spec.ffmpegArgs))

    if (!dry.env.playwrightFound) {
      await assert.rejects(
        execFileAsync(process.execPath, [
          SCRIPT_PATH,
          '--stage', stagePath,
          '--out-dir', join(tmpDir, 'frames'),
          '--mp4', join(tmpDir, 'out.mp4'),
          '--duration', '1',
          '--fps', '10',
          '--engine', 'playwright',
          '--probe-only',
        ], { timeout: 10000 }),
        (err) => {
          if (err.code !== 2) return false
          const parsed = JSON.parse(err.stderr)
          return parsed.ok === false && /refusing to fabricate/i.test(parsed.error)
        }
      )
    }
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('dsh-studio capture-stage CLI returns honest diagnostics and executable command', async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'dsh-v357-cmd-'))
  try {
    const recipes = listShowcaseRecipes()
    const stagePath = join(tmpDir, 'stage.html')
    writeFileSync(stagePath, buildScaffoldStageHtml(recipes[0], { durationSec: 4 }), 'utf8')

    const { stdout } = await execFileAsync(process.execPath, [
      CLI_PATH,
      'capture-stage',
      '--stage', stagePath,
      '--out-dir', join(tmpDir, 'frames'),
      '--mp4', join(tmpDir, 'out.mp4'),
      '--duration', '4',
      '--fps', '30',
      '--probe-only',
    ], { timeout: 10000 })
    const data = JSON.parse(stdout)
    assert.equal(data.ok, true)
    assert.equal(data.dryRun, true)
    assert.equal(typeof data.chromeFound, 'boolean')
    assert.equal(typeof data.ffmpegFound, 'boolean')
    assert.ok(Array.isArray(data.command) && data.command.includes('--probe-only'))
    assert.equal(data.spec.totalFrames, 120)
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
})
