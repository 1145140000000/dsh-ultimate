import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  sanitizeJobState,
  sanitizeManifestStatus,
  sanitizePaceSummary,
  normalizeCliRunEntry,
} from '../lib/cli-run-tracker.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'
import { listShowcaseRecipes } from '../lib/stage-scaffold.js'

const __TEST_DIR = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(__TEST_DIR, '..')
const REPO_ROOT = resolve(PKG_ROOT, '..')

test('v3.0.75 cli-run-tracker sanitizes jobState, manifestStatus, and paceSummary safely without faking COMMITTED', () => {
  assert.equal(sanitizeJobState('capture_ready'), 'CAPTURE_READY')
  assert.equal(sanitizeJobState('BOGUS'), 'unverified')
  assert.equal(sanitizeJobState(null), 'unverified')
  assert.equal(sanitizeJobState('__proto__'), 'unverified')

  assert.equal(sanitizeManifestStatus('committed'), 'COMMITTED')
  assert.equal(sanitizeManifestStatus('stale'), 'STALE')
  assert.equal(sanitizeManifestStatus('invalid'), 'INVALID')
  assert.equal(sanitizeManifestStatus('pending'), 'PENDING')
  assert.equal(sanitizeManifestStatus('FAKE_OK'), 'unverified')
  assert.equal(sanitizeManifestStatus(undefined), 'unverified')

  const oversized = Array.from({ length: 80 }, (_, i) => ({ startSec: i, endSec: i + 1, avgEnergy: i === 0 ? 5 : (i === 1 ? -2 : 0.4) }))
  const ps = sanitizePaceSummary({
    cutCount: -3,
    cutDensityPerMin: NaN,
    verdict: 'NOT_A_VERDICT',
    energyCurve: oversized,
    quietestWindow: { startSec: 0, endSec: 2, avgEnergy: -1 },
    busiestWindow: { startSec: 4, endSec: 6, avgEnergy: 9 },
  })
  assert.equal(ps.cutCount, 0)
  assert.equal(ps.cutDensityPerMin, 0)
  assert.equal(ps.verdict, 'UNSCORED')
  assert.equal(ps.energyCurve.length, 64, 'energyCurve must be capped at 64 points')
  assert.equal(ps.energyCurve[0].avgEnergy, 1, 'energy clamped to <= 1')
  assert.equal(ps.energyCurve[1].avgEnergy, 0, 'energy clamped to >= 0')
  assert.equal(ps.quietestWindow.avgEnergy, 0)
  assert.equal(ps.busiestWindow.avgEnergy, 1)

  const norm = normalizeCliRunEntry({ id: 'r1', command: 'produce-reel' }, { isNew: true })
  assert.equal(norm.jobState, 'unverified')
  assert.equal(norm.manifestStatus, 'unverified')
  assert.equal(norm.paceSummary, null)
})

test('v3.0.75 POST /api/studio/produce-reel returns manifestStatus, jobState, and paceSummary without claiming COMMITTED', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v375-'))
  const server = await startCreativeWebUiServer({
    host: '127.0.0.1',
    port: 0,
    dataRoot: tmp,
    pluginRoot: PKG_ROOT,
    logger: { info: () => {}, warn: () => {}, error: () => {} },
    createDashboardBridge: () => ({
      getOverview: () => ({ ok: true, activeRuns: [], historyProjects: [] }),
    }),
  })
  try {
    const base = server.url.replace(/\/$/, '')
    const toolsHtml = await (await fetch(`${base}/tools`)).text()
    const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__=([^;]+);/)
    const token = csrfMatch ? JSON.parse(csrfMatch[1]) : ''
    assert.ok(token, 'expected csrf token from /tools')

    const recipes = listShowcaseRecipes()
    const res = await fetch(`${base}/api/studio/produce-reel`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: base,
        'x-dsh-csrf-token': token,
      },
      body: JSON.stringify({
        preset: recipes[0].id,
        durationSec: 6,
        fps: 30,
      }),
    })
    assert.equal(res.status, 200)
    const data = await res.json()
    assert.notEqual(data.manifestStatus, 'COMMITTED', 'dryRun must never fake COMMITTED')
    assert.ok(['PENDING', 'INVALID', 'STALE'].includes(data.manifestStatus))
    assert.ok(['CAPTURE_READY', 'FAILED'].includes(data.jobState))
    assert.ok(data.paceSummary && Array.isArray(data.paceSummary.energyCurve))
    assert.ok(typeof data.paceSummary.verdict === 'string')
  } finally {
    await server.close()
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.75 dashboard & showcase include pure-DOM health panel/heatmap, stay mirrored, zero-CDN, and add zero innerHTML needs-review', () => {
  const dash = readFileSync(join(PKG_ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  const show = readFileSync(join(PKG_ROOT, 'ui', 'preset-showcase.html'), 'utf8')

  // Dashboard checks
  assert.match(dash, /id="jobHealthPanel"/)
  assert.match(dash, /renderPaceHeatmapEl/)
  assert.match(dash, /证据未核验/)
  assert.match(dash, /状态:/)
  assert.match(dash, /节奏:/)
  assert.doesNotMatch(dash, /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i)

  // Showcase checks
  assert.match(show, /d\.jobState/)
  assert.match(show, /d\.manifestStatus/)
  assert.match(show, /d\.paceSummary/)
  assert.doesNotMatch(show, /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i)

  // Mirror sync & audit-innerhtml needs-review (complete-repo baseline 16; v75 adds zero)
  const syncOut = execFileSync(process.execPath, [join(REPO_ROOT, 'scripts', 'sync-ui-mirrors.mjs'), '--check'], { encoding: 'utf8' })
  assert.match(syncOut, /OK: 33 file\(s\) byte-identical/)

  const auditOut = execFileSync(process.execPath, [join(REPO_ROOT, 'scripts', 'audit-innerhtml.mjs')], { encoding: 'utf8' })
  const m = auditOut.match(/needs-review=(\d+)/)
  assert.ok(m, 'audit-innerhtml must report needs-review count')
  assert.ok(Number(m[1]) <= 16, `expected needs-review <= 16 (baseline), got ${m[1]}`)
})
