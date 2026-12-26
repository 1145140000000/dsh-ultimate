import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'

const pkgRoot = fileURLToPath(new URL('..', import.meta.url))
const sealUrl = new URL('../lib/internal/evidence-seal.js', import.meta.url).href
const trustUrl = new URL('../lib/evidence-trust.js', import.meta.url).href

test('phase31 [1]: VERSION, package.json, and index.js <= 120KB', () => {
  const v = readFileSync(join(pkgRoot, 'VERSION'), 'utf8').trim()
  const rootPkg = JSON.parse(readFileSync(join(pkgRoot, '..', 'package.json'), 'utf8'))
  const pkg = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'))
  assert.match(v, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(rootPkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  const indexBytes = statSync(join(pkgRoot, 'index.js')).size
  assert.ok(indexBytes <= 120 * 1024, `index.js must be <= 122880 bytes, got ${indexBytes}`)
})

test('phase31 [2]: cross-process audio ledger verifies with shared secret, returns secret-not-configured without secret, and rejects tampered file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-xproc-p31-'))
  const ledgerFile = join(dir, 'ledger.json')
  try {
    // Process A writes ledger WITH explicit shared secret
    const tok = execFileSync(process.execPath, [
      '--input-type=module',
      '-e',
      `import { _recordAudioAnalyzerEvidence } from ${JSON.stringify(sealUrl)};
       const t = _recordAudioAnalyzerEvidence({ bpm: 120, source: 'audio-analyzer', durationSec: 6, contentHash: 'c'.repeat(64) });
       process.stdout.write(t);`,
    ], { env: { ...process.env, DSH_AUDIO_EVIDENCE_LEDGER: ledgerFile, DSH_AUDIO_EVIDENCE_SECRET: 'shared-secret-p31' } }).toString('utf8').trim()
    assert.ok(tok.startsWith('aev_hmac_'))

    // Process B verifies WITH same secret -> ok: true
    const okOut = JSON.parse(execFileSync(process.execPath, [
      '--input-type=module',
      '-e',
      `import { verifyRuntimeAudioEvidence } from ${JSON.stringify(trustUrl)};
       console.log(JSON.stringify(verifyRuntimeAudioEvidence(${JSON.stringify(tok)}, { bpm: 120, durationSec: 6 })));`,
    ], { env: { ...process.env, DSH_AUDIO_EVIDENCE_LEDGER: ledgerFile, DSH_AUDIO_EVIDENCE_SECRET: 'shared-secret-p31' } }).toString('utf8'))
    assert.equal(okOut.ok, true)
    assert.equal(okOut.ledgerIntegrity, 'ok')

    // Process B verifies WITHOUT secret -> secret-not-configured (NOT tampered!)
    const envNoSecret = { ...process.env, DSH_AUDIO_EVIDENCE_LEDGER: ledgerFile }
    delete envNoSecret.DSH_AUDIO_EVIDENCE_SECRET
    const noSecOut = JSON.parse(execFileSync(process.execPath, [
      '--input-type=module',
      '-e',
      `import { verifyRuntimeAudioEvidence } from ${JSON.stringify(trustUrl)};
       console.log(JSON.stringify(verifyRuntimeAudioEvidence(${JSON.stringify(tok)}, { bpm: 120, durationSec: 6 })));`,
    ], { env: envNoSecret }).toString('utf8'))
    assert.equal(noSecOut.ok, false)
    assert.equal(noSecOut.reason, 'secret-not-configured')
    assert.equal(noSecOut.ledgerTampered, false)

    // Process B verifies tampered file WITH same secret -> ledger-integrity-tampered
    const raw = JSON.parse(readFileSync(ledgerFile, 'utf8'))
    raw.entries[tok].bpm = 240
    writeFileSync(ledgerFile, JSON.stringify(raw), 'utf8')
    const tampOut = JSON.parse(execFileSync(process.execPath, [
      '--input-type=module',
      '-e',
      `import { verifyRuntimeAudioEvidence } from ${JSON.stringify(trustUrl)};
       console.log(JSON.stringify(verifyRuntimeAudioEvidence(${JSON.stringify(tok)}, { bpm: 120, durationSec: 6 })));`,
    ], { env: { ...process.env, DSH_AUDIO_EVIDENCE_LEDGER: ledgerFile, DSH_AUDIO_EVIDENCE_SECRET: 'shared-secret-p31' } }).toString('utf8'))
    assert.equal(tampOut.ok, false)
    assert.equal(tampOut.reason, 'ledger-integrity-tampered')
    assert.equal(tampOut.ledgerTampered, true)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase31 [3]: auditHtmlSceneLayout enforces htmlVideoBinding (verified / mismatch / unbound)', () => {
  const html = '<html><body><script>window.renderFrame=()=>({})</script></body></html>'
  const h = createHash('sha256').update(html).digest('hex')
  assert.equal(auditHtmlSceneLayout({ html }).evidence.htmlVideoBinding.status, 'unbound')
  const partialRes = auditHtmlSceneLayout({ html, expectedHtmlHash: h }); assert.equal(partialRes.evidence.htmlVideoBinding.status, 'partial'); assert.equal(partialRes.passed, false); assert.ok(partialRes.unverifiedChecks.includes('html-video-binding'))
  const bad = auditHtmlSceneLayout({ html, expectedHtmlHash: 'f'.repeat(64) })
  assert.equal(bad.passed, false)
  assert.equal(bad.evidence.htmlVideoBinding.status, 'mismatch')
})

test('phase31 [4]: README documents known limitations and security boundaries', () => {
  const readme = readFileSync(join(pkgRoot, 'README.md'), 'utf8')
  assert.ok(readme.includes('已知限制与安全边界 (phase31)'))
  assert.ok(readme.includes('DSH_AUDIO_EVIDENCE_SECRET'))
  assert.ok(readme.includes('V8 isolate'))
  assert.ok(readme.includes('creative_setup_diagnose'))
})
