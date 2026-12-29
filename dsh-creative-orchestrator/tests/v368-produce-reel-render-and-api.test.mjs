import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runReelPipeline } from '../lib/reel-pipeline.js'
import { listShowcaseRecipes } from '../lib/stage-scaffold.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

test('v3.0.68 runReelPipeline refuses --render when strict gate fails and rejects unsafe mp4/engine', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v368-gate-'))
  try {
    const recipe = listShowcaseRecipes()[0]
    const blocked = await runReelPipeline({
      preset: recipe.id,
      durationSec: 4,
      fps: 24,
      outDir: 'blocked-render',
      allowedRoot: tmp,
      dataRoot: join(tmp, 'data'),
      render: true,
      strict: true,
      engine: 'cdp',
      mp4: 'demo.mp4',
    })
    assert.equal(blocked.ok, false)
    assert.equal(blocked.rendered, false)
    assert.equal(blocked.renderedMp4, null)
    assert.equal(blocked.mp4Bytes, 0)
    assert.equal(blocked.exitCode, 2)
    assert.ok(blocked.summary.blockedBy.includes('antiPptGate'))
    assert.match(String(blocked.renderError || ''), /blocked by gate/i)
    assert.ok(Array.isArray(blocked.renderCommand))
    assert.ok(blocked.renderCommand.includes('--engine'))
    assert.ok(blocked.renderCommand.includes('cdp'))

    await assert.rejects(() => runReelPipeline({ preset: recipe.id, outDir: 'a', allowedRoot: tmp, mp4: '../evil.mp4' }), /traversal|invalid/i)
    await assert.rejects(() => runReelPipeline({ preset: recipe.id, outDir: 'a', allowedRoot: tmp, mp4: 'not-video.txt' }), /mp4/i)
    await assert.rejects(() => runReelPipeline({ preset: recipe.id, outDir: 'a', allowedRoot: tmp, engine: 'bogus' }), /engine/i)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.68 runReelPipeline runs shell-free captureScript when gates pass and records mp4Bytes', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v368-cap-'))
  try {
    const stubScript = join(tmp, 'stub-capture.mjs')
    writeFileSync(
      stubScript,
      `import { writeFileSync } from 'node:fs'
const idx = process.argv.indexOf('--mp4')
const out = idx >= 0 ? process.argv[idx + 1] : ''
if (!out) process.exit(1)
writeFileSync(out, Buffer.alloc(128, 1))
`,
      'utf8'
    )
    const recipe = listShowcaseRecipes()[0]
    const res = await runReelPipeline({
      preset: recipe.id,
      durationSec: 4,
      fps: 24,
      outDir: 'ok-render',
      allowedRoot: tmp,
      dataRoot: join(tmp, 'data'),
      layers: { hero: 'assets/hero.png' },
      render: true,
      strict: true,
      engine: 'cdp',
      mp4: 'out.mp4',
      captureScript: stubScript,
    })
    assert.equal(res.ok, true)
    assert.equal(res.rendered, true)
    assert.equal(res.mp4Bytes, 128)
    assert.equal(res.runReceipt.mp4Bytes, 128)
    assert.ok(String(res.renderedMp4).endsWith('out.mp4'))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.68 POST /api/studio/produce-reel enforces CSRF, rejects bad JSON (400), and runs dryRun safely', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v368-api-'))
  const srv = await startCreativeWebUiServer({ port: 0, host: '127.0.0.1', dataRoot: tmp, createDashboardBridge: () => ({ handle: async () => null }) })
  try {
    const base = srv.url.replace(/\/+$/, '')
    const recipe = listShowcaseRecipes()[0]

    // Grab CSRF token from /tools HTML
    const toolsHtml = await (await fetch(`${base}/tools`)).text()
    const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__=([^;]+);/)
    const csrf = csrfMatch ? JSON.parse(csrfMatch[1]) : ''
    assert.ok(csrf, 'expected server csrfToken')

    // Missing CSRF -> 403
    const r403 = await fetch(`${base}/api/studio/produce-reel`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ preset: recipe.id }),
    })
    assert.equal(r403.status, 403)

    // Invalid JSON -> 400
    const rBadJson = await fetch(`${base}/api/studio/produce-reel`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: '{not-json',
    })
    assert.equal(rBadJson.status, 400)

    // Non-object JSON -> 400
    const rArr = await fetch(`${base}/api/studio/produce-reel`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: '[]',
    })
    assert.equal(rArr.status, 400)

    // Valid request -> 200 with dryRun forced true and complete payload
    const rOk = await fetch(`${base}/api/studio/produce-reel`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({
        preset: recipe.id,
        durationSec: 4,
        fps: 24,
        withAudio: true,
        fourthWall: true,
        strict: true,
        dryRun: false,
        render: true,
      }),
    })
    assert.equal(rOk.status, 200)
    const data = await rOk.json()
    assert.equal(data.dryRun, true)
    assert.equal(data.ok, false)
    assert.ok(Array.isArray(data.blockedBy) && data.blockedBy.includes('antiPptGate'))
    assert.ok(data.antiPptGate && typeof data.antiPptGate.score === 'number')
    assert.ok(data.tasteGate && typeof data.tasteGate.score === 'number')
    assert.ok(data.telemetry && data.telemetry.sampledFrames >= 2)
    assert.ok(data.capturePlan && data.capturePlan.totalFrames === 96)
    assert.match(String(data.scorecard || ''), /DSH 一键成片门禁流水线/)
  } finally {
    await srv.close()
    rmSync(tmp, { recursive: true, force: true })
  }
})
