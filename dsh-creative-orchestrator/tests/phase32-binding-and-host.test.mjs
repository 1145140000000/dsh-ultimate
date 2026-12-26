import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { diagnoseEnvironment } from '../lib/diagnostics.js'
import { applyHostIntegrationDefaults } from '../lib/setup.js'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'
import { auditHtmlSceneLayout, createRenderBinding } from '../lib/pre-render-audit.js'

const pkgRoot = fileURLToPath(new URL('..', import.meta.url))

test('phase32 [1]: VERSION, package.json, and ROADMAP.md match 3.0.0-phase32', () => {
  const v = readFileSync(join(pkgRoot, 'VERSION'), 'utf8').trim()
  const rootPkg = JSON.parse(readFileSync(join(pkgRoot, '..', 'package.json'), 'utf8'))
  const pkg = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'))
  assert.match(v, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(rootPkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  const roadmap = readFileSync(join(pkgRoot, 'ROADMAP.md'), 'utf8')
  assert.ok(roadmap.includes('P0'))
  assert.ok(roadmap.includes('P1'))
  assert.ok(roadmap.includes('P2'))
  assert.ok(roadmap.includes('验收标准'))
})

const _p32Chromium = resolveChromiumExecutable()
test('phase32 [2]: applyHostIntegrationDefaults lifts live diagnoseEnvironment from 2/5 to 4/5', { skip: _p32Chromium ? false : 'chromium binary not found' }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-host-p32-'))
  try {
    const before = await diagnoseEnvironment({}, {})
    assert.equal(before.ready, 2)
    assert.equal(before.total, 5)

    const chromiumPath = resolveChromiumExecutable()
    const { config, applied } = applyHostIntegrationDefaults({
      config: {},
      mediaRoots: [dir],
      chromiumPath,
    })
    assert.ok(applied.includes('mediaRoots'))
    assert.ok(applied.includes('rendererAdapter'))

    const after = await diagnoseEnvironment(config, {})
    assert.equal(after.ready, 4)
    assert.equal(after.total, 5)
    assert.equal(after.checks.find(c => c.id === 'host-llm-stream').ok, false)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase32 [3]: createRenderBinding + auditHtmlSceneLayout enforces dual html & video sha256 binding', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-bind-p32-'))
  try {
    const html = '<html><body><script>window.renderFrame=()=>({})</script></body></html>'
    const f1 = join(dir, 'real.mp4')
    const f2 = join(dir, 'swapped.mp4')
    writeFileSync(f1, Buffer.from('REAL-VIDEO-BYTES-1'))
    writeFileSync(f2, Buffer.from('SWAPPED-VIDEO-BYTES-2'))

    const b = createRenderBinding({ html, videoPath: f1, writeManifest: false })
    const okRes = auditHtmlSceneLayout({
      html,
      renderedVideoPath: f1,
      expectedHtmlHash: b.htmlSha256,
      expectedVideoSha256: b.videoSha256,
    })
    assert.equal(okRes.evidence.htmlVideoBinding.status, 'verified')

    const partialRes = auditHtmlSceneLayout({
      html,
      renderedVideoPath: f1,
      expectedHtmlHash: b.htmlSha256,
    })
    assert.equal(partialRes.evidence.htmlVideoBinding.status, 'partial')

    const swapRes = auditHtmlSceneLayout({
      html,
      renderedVideoPath: f2,
      expectedHtmlHash: b.htmlSha256,
      expectedVideoSha256: b.videoSha256,
    })
    assert.equal(swapRes.passed, false)
    assert.equal(swapRes.evidence.htmlVideoBinding.status, 'mismatch')
    assert.ok(swapRes.issues.some(i => i.code === 'VIDEO_SHA256_MISMATCH'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
