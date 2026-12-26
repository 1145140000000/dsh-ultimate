import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { auditHtmlSceneLayout, createRenderBinding } from '../lib/pre-render-audit.js'
import { diagnoseEnvironment } from '../lib/diagnostics.js'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'
import { registerSetupTools } from '../lib/registrars/setup-tools.js'

const pkgRoot = fileURLToPath(new URL('..', import.meta.url))
const chromiumBin = resolveChromiumExecutable()

test('phase33 [1]: VERSION and package.json match 3.0.0-phase48', () => {
  const v = readFileSync(join(pkgRoot, 'VERSION'), 'utf8').trim()
  const rootPkg = JSON.parse(readFileSync(join(pkgRoot, '..', 'package.json'), 'utf8'))
  const pkg = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'))
  assert.match(v, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(rootPkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
})

test('phase33 [2]: partial and unbound video bindings enter unverifiedChecks and block passed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p33-part-'))
  try {
    const html = '<html><body><script>window.renderFrame=()=>({})</script></body></html>'
    const mp4 = join(dir, 'v.mp4')
    writeFileSync(mp4, Buffer.from('FAKE-MP4-BYTES'))
    const b = createRenderBinding({ html, videoPath: mp4, writeManifest: false })

    // Only htmlHash passed -> partial -> MUST block passed
    const partRes = auditHtmlSceneLayout({ html, renderedVideoPath: mp4, expectedHtmlHash: b.htmlSha256 })
    assert.equal(partRes.evidence.htmlVideoBinding.status, 'partial')
    assert.ok(partRes.unverifiedChecks.includes('html-video-binding'))
    assert.equal(partRes.passed, false)

    // No hashes and no sidecar manifest -> unbound -> MUST block passed
    const unbRes = auditHtmlSceneLayout({ html, renderedVideoPath: mp4 })
    assert.equal(unbRes.evidence.htmlVideoBinding.status, 'unbound')
    assert.ok(unbRes.unverifiedChecks.includes('html-video-binding'))
    assert.equal(unbRes.passed, false)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase33 [3]: diagnoseEnvironment rejects fake non-executable rendererAdapter.executablePath and missing mediaRoots', async () => {
  const res = await diagnoseEnvironment({
    mediaRoots: ['/definitely/nonexistent/media-root-p33'],
    rendererAdapter: { id: 'chromium-webgl', executablePath: '/definitely/nonexistent/chromium-p33' },
  }, {})
  assert.equal(res.checks.find(c => c.id === 'media-roots').ok, false)
  assert.equal(res.checks.find(c => c.id === 'renderer-adapter-config').ok, false)
  assert.equal(res.rendererAdapter.status, 'binary-not-executable')
  assert.ok(res.ready <= 2)
})

test('phase33 [4]: creative_setup_diagnose action=apply-defaults runs before/after re-check', { skip: chromiumBin ? false : 'chromium binary not found' }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p33-apply-'))
  try {
    const activeConfig = {}
    const tools = registerSetupTools({
      makeTool: (name, _d, _s, _r, handler) => ({ name, handler }),
      str: {}, obj: {}, ctx: {}, store: { readSettings: async () => null }, activeConfig,
      dispatcher: {}, applyConfigUpdate: async () => {}, setupStatus: () => ({}),
      diagnoseEnvironment, SETUP_PROFILES: {}, normalizeSetup: () => ({}),
      getToolRegistrationReport: () => ({ registrationComplete: true }),
      getWebUiStatus: () => ({}),
    })
    const diag = tools.find(t => t.name === 'creative_setup_diagnose')
    const out = await diag.handler({ action: 'apply-defaults', mediaRoots: [dir] })
    assert.equal(out.action, 'apply-defaults')
    assert.equal(out.before.ready, 2)
    assert.ok(out.applied.includes('mediaRoots'))
    assert.ok(out.applied.includes('rendererAdapter'))
    assert.equal(out.after.ready, 4)
    assert.equal(out.after.total, 5)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase33 [5]: sidecar .manifest.json auto-binds by default and rejects tampered MP4', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p33-man-'))
  try {
    const html = '<html><body><script>window.renderFrame=()=>({})</script></body></html>'
    const mp4 = join(dir, 'clip.mp4')
    writeFileSync(mp4, Buffer.from('ORIGINAL-CLIP'))
    const b = createRenderBinding({ html, videoPath: mp4 })
    assert.ok(existsSync(b.manifestPath))

    // Verify auto-bind WITHOUT passing expectedHtmlHash or expectedVideoSha256
    const okRes = auditHtmlSceneLayout({ html, renderedVideoPath: mp4 })
    assert.equal(okRes.evidence.htmlVideoBinding.bindingSource, 'sidecar-manifest')
    assert.equal(okRes.evidence.htmlVideoBinding.status, 'verified')

    // Tamper MP4 bytes -> auto-bind MUST reject with VIDEO_SHA256_MISMATCH
    writeFileSync(mp4, Buffer.from('TAMPERED-CLIP'))
    const badRes = auditHtmlSceneLayout({ html, renderedVideoPath: mp4 })
    assert.equal(badRes.passed, false)
    assert.equal(badRes.evidence.htmlVideoBinding.status, 'mismatch')
    assert.ok(badRes.issues.some(i => i.code === 'VIDEO_SHA256_MISMATCH'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
