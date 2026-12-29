import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ALLOWED_CAPTURE_ENGINES,
  resolveCaptureEngine,
  buildChromiumCdpArgs,
  MinimalCdpClient,
} from '../lib/frame-capture-runner.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

const execFileAsync = promisify(execFile)
const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '../..')
const SCRIPT_PATH = resolve(REPO_ROOT, 'scripts/capture-stage-frames.mjs')

test('v358 resolveCaptureEngine handles auto/playwright/cdp and rejects invalid values', () => {
  assert.deepEqual([...ALLOWED_CAPTURE_ENGINES].sort(), ['auto', 'cdp', 'playwright'])
  assert.equal(resolveCaptureEngine('auto', { playwrightFound: true, chromeFound: true }), 'playwright')
  assert.equal(resolveCaptureEngine('auto', { playwrightFound: false, chromeFound: true }), 'cdp')
  assert.equal(resolveCaptureEngine('auto', { playwrightFound: false, chromeFound: false }), 'none')
  assert.equal(resolveCaptureEngine('playwright', { playwrightFound: false, chromeFound: true }), 'none')
  assert.equal(resolveCaptureEngine('cdp', { playwrightFound: true, chromeFound: true }), 'cdp')
  assert.equal(resolveCaptureEngine('cdp', { playwrightFound: true, chromeFound: false }), 'none')
  assert.throws(() => resolveCaptureEngine('bogus'), /invalid capture engine/)
})

test('v358 buildChromiumCdpArgs enforces loopback binding and blocks control chars', () => {
  const args = buildChromiumCdpArgs({ width: 1280, height: 720, userDataDir: '/tmp/dsh-cdp-test' })
  assert.ok(args.includes('--headless=new'))
  assert.ok(args.includes('--disable-gpu'))
  assert.ok(args.includes('--no-sandbox'))
  assert.ok(args.includes('--remote-debugging-address=127.0.0.1'))
  assert.ok(args.includes('--remote-debugging-port=0'))
  assert.ok(args.includes('--window-size=1280,720'))
  assert.throws(() => buildChromiumCdpArgs({ userDataDir: '/tmp/bad\0dir' }), /invalid userDataDir/)
  assert.throws(() => buildChromiumCdpArgs({ userDataDir: '/tmp/bad\ndir' }), /invalid userDataDir/)
})

test('v358 MinimalCdpClient refuses non-loopback WebSocket URLs (SSRF guard)', () => {
  assert.throws(() => new MinimalCdpClient('ws://example.com:9222/devtools/page/1'), /non-loopback/)
  assert.throws(() => new MinimalCdpClient('wss://127.0.0.1:9222/devtools/page/1'), /non-loopback/)
  assert.throws(() => new MinimalCdpClient('ws://169.254.169.254:80/latest'), /non-loopback/)
  const ok = new MinimalCdpClient('ws://127.0.0.1:9222/devtools/page/1')
  assert.equal(ok.url.hostname, '127.0.0.1')
})

test('v358 capture-stage-frames.mjs --engine auto/playwright/bogus CLI checks', async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'dsh-v358-'))
  try {
    const recipes = listShowcaseRecipes()
    const stagePath = join(tmpDir, 'stage.html')
    writeFileSync(stagePath, buildScaffoldStageHtml(recipes[0], { durationSec: 2 }), 'utf8')

    const { stdout } = await execFileAsync(process.execPath, [
      SCRIPT_PATH,
      '--stage', stagePath,
      '--out-dir', join(tmpDir, 'frames'),
      '--mp4', join(tmpDir, 'out.mp4'),
      '--duration', '2',
      '--fps', '12',
      '--engine', 'auto',
      '--dry-run',
    ], { timeout: 10000 })
    const dry = JSON.parse(stdout)
    assert.equal(dry.ok, true)
    assert.equal(dry.env.engineRequested, 'auto')
    if (!dry.env.playwrightFound && dry.env.chromeFound) {
      assert.equal(dry.env.engineSelected, 'cdp')
    }

    await assert.rejects(
      execFileAsync(process.execPath, [
        SCRIPT_PATH,
        '--stage', stagePath,
        '--engine', 'bogus',
        '--dry-run',
      ], { timeout: 5000 }),
      (err) => err.code === 1
    )

    if (!dry.env.playwrightFound) {
      await assert.rejects(
        execFileAsync(process.execPath, [
          SCRIPT_PATH,
          '--stage', stagePath,
          '--out-dir', join(tmpDir, 'frames2'),
          '--mp4', join(tmpDir, 'out2.mp4'),
          '--duration', '1',
          '--fps', '10',
          '--engine', 'playwright',
          '--probe-only',
        ], { timeout: 10000 }),
        (err) => err.code === 2
      )
    }
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
})
