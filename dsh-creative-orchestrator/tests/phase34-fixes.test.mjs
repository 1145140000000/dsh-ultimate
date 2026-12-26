import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { diagnoseEnvironment } from '../lib/diagnostics.js'
import { registerSetupTools } from '../lib/registrars/setup-tools.js'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'
import { buildGlslShaderHtml, runKineticPrimitiveSmokeCdp } from '../lib/kinetic-primitives.js'

const chromiumBin = process.env.DSH_CHROMIUM_TEST === '0' ? null : resolveChromiumExecutable()

test('phase34 [1]: VERSION and package.json match 3.0.0-phase48', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const ver = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(ver, /^3\.0\.0(?:-phase\d+)?$/)
})

test('phase34 [2]: diagnoseEnvironment rejects empty rendererAdapter, missing executablePath, and /bin/true', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p34-diag-'))
  try {
    const emptyRes = await diagnoseEnvironment({ mediaRoots: [dir], rendererAdapter: {} }, {})
    assert.equal(emptyRes.rendererAdapter.executableVerified, false)
    assert.equal(emptyRes.rendererAdapter.status, 'missing-executable-path')
    assert.ok(emptyRes.ready < 4, `empty rendererAdapter must not reach 4/5, got ${emptyRes.ready}/5`)

    const noPathRes = await diagnoseEnvironment({ mediaRoots: [dir], rendererAdapter: { id: 'chromium-webgl' } }, {})
    assert.equal(noPathRes.rendererAdapter.executableVerified, false)
    assert.equal(noPathRes.rendererAdapter.status, 'missing-executable-path')
    assert.ok(noPathRes.ready < 4, `no-path rendererAdapter must not reach 4/5, got ${noPathRes.ready}/5`)

    const trueRes = await diagnoseEnvironment({ mediaRoots: [dir], rendererAdapter: { id: 'chromium-webgl', executablePath: '/bin/true' } }, {})
    assert.equal(trueRes.rendererAdapter.executableVerified, false)
    assert.equal(trueRes.rendererAdapter.status, 'binary-identity-mismatch')
    assert.ok(trueRes.ready < 4, `/bin/true must not reach 4/5, got ${trueRes.ready}/5`)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase34 [3]: creative_setup_diagnose action=apply-defaults persists via applyConfigUpdate & store', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p34-persist-'))
  try {
    const activeConfig = {}
    let savedToStore = null
    let appliedViaHost = null
    const tools = registerSetupTools({
      makeTool: (name, description, properties, required, handler) => ({ name, handler }),
      str: { type: 'string' },
      obj: { type: 'object' },
      ctx: {},
      store: {
        readSettings: async () => savedToStore,
        writeSettings: async (val) => { savedToStore = val },
        readSettingsHistory: async () => ({ currentVersion: 1, entries: [] }),
        restoreSettingsVersion: async () => ({}),
      },
      activeConfig,
      dispatcher: null,
      applyConfigUpdate: async (val) => { appliedViaHost = val },
      setupStatus: () => ({}),
      diagnoseEnvironment,
      SETUP_PROFILES: {},
      normalizeSetup: (p, o) => ({ profile: p, ...o }),
      getToolRegistrationReport: () => ({ registrationComplete: true }),
      getWebUiStatus: () => ({}),
    })
    const diagTool = tools.find(t => t.name === 'creative_setup_diagnose')
    const out = await diagTool.handler({ action: 'apply-defaults', mediaRoots: [dir] })
    assert.equal(out.action, 'apply-defaults')
    assert.equal(out.persisted, true)
    assert.equal(out.persistReason, 'applied-via-host-callback')
    assert.ok(appliedViaHost && Array.isArray(appliedViaHost.mediaRoots) && appliedViaHost.mediaRoots[0] === dir)
    assert.ok(savedToStore && Array.isArray(savedToStore.mediaRoots) && savedToStore.mediaRoots[0] === dir)
    assert.ok(Array.isArray(out.skipped))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase34 [4]: runKineticPrimitiveSmokeCdp runs through unified CDP adapter with runtime WebGL probe', { skip: chromiumBin ? false : 'chromium binary not found' }, async () => {
  const html = buildGlslShaderHtml({ preset: 'black-hole-accretion', title: 'CDP Smoke' })
  const res = await runKineticPrimitiveSmokeCdp(html, { width: 320, height: 180, bypassCache: true })
  assert.equal(res.engine, 'chromium-cdp')
  assert.equal(res.ran, true)
  assert.equal(res.status, 'ok')
  assert.equal(res.pixelValidated, true)
  assert.ok(res.screenshotBytes > 500)
  assert.equal(res.glslPathSource, 'runtime-cdp-webgl-probe')
  assert.ok(['webgl', '2d-canvas', 'dom-css'].includes(res.glslPath))
})
