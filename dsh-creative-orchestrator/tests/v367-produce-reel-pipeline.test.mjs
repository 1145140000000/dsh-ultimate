import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runReelPipeline } from '../lib/reel-pipeline.js'
import { listShowcaseRecipes } from '../lib/stage-scaffold.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const CLI_PATH = resolve(__dirname, '../bin/dsh-studio.mjs')

test('v3.0.67 runReelPipeline supports dryRun in memory without writing files', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v367-dry-'))
  try {
    const recipe = listShowcaseRecipes()[0]
    const res = await runReelPipeline({
      preset: recipe.id,
      durationSec: 4,
      fps: 24,
      width: 1280,
      height: 720,
      outDir: 'reel-dry',
      allowedRoot: tmp,
      dataRoot: join(tmp, 'data'),
      fourthWall: true,
      withAudio: true,
      dryRun: true,
    })
    assert.equal(res.dryRun, true)
    assert.equal(res.stageHtmlPath, null)
    assert.equal(res.capturePlanPath, null)
    assert.equal(existsSync(join(tmp, 'reel-dry')), false)
    assert.equal(res.capturePlan.totalFrames, 96)
    assert.equal(res.capturePlan.withAudio, true)
    assert.ok(res.capturePlan.captureCommand.includes('--with-audio'))
    assert.ok(res.antiPptGate && typeof res.antiPptGate.score === 'number')
    assert.ok(res.tasteGate && typeof res.tasteGate.score === 'number')
    assert.ok(res.telemetry && res.telemetry.sampledFrames >= 2)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.67 runReelPipeline writes stage.html, capture-plan.json, and persistent run receipt', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v367-write-'))
  try {
    const recipe = listShowcaseRecipes()[0]
    const dataRoot = join(tmp, 'data')
    const res = await runReelPipeline({
      preset: recipe.id,
      durationSec: 4,
      fps: 30,
      outDir: 'reel-out',
      allowedRoot: tmp,
      dataRoot,
      layers: { hero: 'assets/hero.png' },
      withAudio: true,
      strict: true,
    })
    assert.equal(res.ok, true)
    assert.equal(res.passed, true)
    assert.ok(existsSync(res.stageHtmlPath))
    assert.ok(existsSync(res.capturePlanPath))
    const plan = JSON.parse(readFileSync(res.capturePlanPath, 'utf8'))
    assert.equal(plan.totalFrames, 120)
    assert.equal(plan.withAudio, true)
    assert.equal(res.runReceipt.command, 'produce-reel')
    assert.equal(res.runReceipt.antiPptGate.status, 'passed')
    assert.equal(typeof res.runReceipt.tasteGate.score, 'number')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.67 produce-reel CLI blocks missing layers under --strict and prints summary scorecard when passing', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v367-cli-'))
  try {
    const recipe = listShowcaseRecipes()[0]
    const dataRoot = join(tmp, 'data')

    // Missing layers under --strict -> exit 2
    let exitCode = 0
    let stdout = ''
    try {
      stdout = execFileSync('node', [
        CLI_PATH, 'produce-reel',
        '--preset', recipe.id,
        '--duration', '4',
        '--fps', '24',
        '--out-dir', 'blocked-reel',
        '--allowed-root', tmp,
        '--dataRoot', dataRoot,
        '--strict',
      ], { encoding: 'utf8', timeout: 15000 })
    } catch (err) {
      exitCode = err.status
      stdout = String(err.stdout || '')
    }
    assert.equal(exitCode, 2, 'produce-reel --strict must exit 2 when layers are missing')
    const blocked = JSON.parse(stdout)
    assert.equal(blocked.ok, false)
    assert.ok(blocked.summary.blockedBy.includes('antiPptGate'))
    assert.ok(blocked.suggestions.length >= 1)

    // With bound layers + --with-audio + --format summary -> exit 0
    const summaryOut = execFileSync('node', [
      CLI_PATH, 'produce-reel',
      '--preset', recipe.id,
      '--duration', '4',
      '--fps', '24',
      '--out-dir', 'passed-reel',
      '--allowed-root', tmp,
      '--dataRoot', dataRoot,
      '--layers', JSON.stringify({ hero: 'assets/hero.png' }),
      '--with-audio',
      '--strict',
      '--format', 'summary',
    ], { encoding: 'utf8', timeout: 15000 })
    assert.match(summaryOut, /DSH 一键成片门禁流水线/)
    assert.match(summaryOut, /PASS 放行/)
    assert.match(summaryOut, /含节拍音频/)
    assert.match(summaryOut, /stage\.html/)
    assert.match(summaryOut, /capture-plan\.json/)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.67 runReelPipeline rejects path traversal, null bytes, and prototype keys', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v367-sec-'))
  try {
    const recipe = listShowcaseRecipes()[0]
    await assert.rejects(() => runReelPipeline({ preset: recipe.id, outDir: '../escape', allowedRoot: tmp }), /traversal|escapes/i)
    await assert.rejects(() => runReelPipeline({ preset: recipe.id, outDir: 'bad\0dir', allowedRoot: tmp }), /null byte/i)
    await assert.rejects(() => runReelPipeline({ preset: '__proto__', outDir: 'ok', allowedRoot: tmp }), /preset|prototype/i)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
