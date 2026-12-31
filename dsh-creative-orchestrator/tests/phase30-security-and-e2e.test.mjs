import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import * as evidenceTrust from '../lib/evidence-trust.js'
import { _recordAudioAnalyzerEvidence } from '../lib/internal/evidence-seal.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { registerRenderAndAuditTools } from '../lib/registrars/render-and-audit-tools.js'
import { registerSetupTools } from '../lib/registrars/setup-tools.js'

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const t = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0)
  return Buffer.concat([len, t, data, crcBuf])
}

function makeTestPng(width, height, pixelFn) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8; ihdr[9] = 2 // 8-bit RGB
  const raw = Buffer.alloc(height * (1 + width * 3))
  for (let y = 0; y < height; y++) {
    const rowOff = y * (1 + width * 3)
    raw[rowOff] = 0
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixelFn(x, y)
      const p = rowOff + 1 + x * 3
      raw[p] = r; raw[p + 1] = g; raw[p + 2] = b
    }
  }
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0))])
}

test('phase30 [1]: VERSION, package.json, and exports isolation match 3.0.0-phase30', () => {
  const v = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  const rootPkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.match(v, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(rootPkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.equal(pkg.exports['./internal/*'], null)
  assert.equal(pkg.exports['./lib/internal/*'], null)
})

test('phase30 [2]: public lib/evidence-trust.js exposes NO seal/register/sign mutators and documents threat model', () => {
  assert.equal(evidenceTrust._sealRuntimeEvidence, undefined)
  assert.equal(evidenceTrust._recordAudioAnalyzerEvidence, undefined)
  assert.equal(evidenceTrust._signAudioTokenInternal, undefined)
  assert.ok(Array.isArray(evidenceTrust.EVIDENCE_THREAT_MODEL.protects))
  assert.ok(Array.isArray(evidenceTrust.EVIDENCE_THREAT_MODEL.doesNotProtect))
  assert.ok(evidenceTrust.EVIDENCE_THREAT_MODEL.doesNotProtect.some(s => s.includes('V8 isolate')))

  // Self-promoting wrapEvidence is downgraded
  const w = evidenceTrust.wrapEvidence({ ok: true }, { trustLevel: evidenceTrust.TRUST_LEVELS.RUNTIME_MEASURED })
  assert.equal(w.trusted, false)
  assert.equal(evidenceTrust.isTrustedEvidence(w), false)

  // Caller-supplied fake ghosting audit with trustLevel is rejected
  const audit = auditHtmlSceneLayout({
    html: '<html><body><script>window.renderFrame=()=>({})</script></body></html>',
    transitionOverlapAudit: { ok: true, trustLevel: 'runtime-measured', trusted: true },
  })
  assert.equal(audit.evidence.overlapContactSheet.subtitleGhostingConclusion, 'self-reported-unverified')
})

test('phase30 [3]: tampered persisted audio ledger is rejected via HMAC MAC verification', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-ledger-p30-'))
  const ledgerFile = join(dir, 'ledger.json')
  const prevEnv = process.env.DSH_AUDIO_EVIDENCE_LEDGER
  const prevSec = process.env.DSH_AUDIO_EVIDENCE_SECRET
  process.env.DSH_AUDIO_EVIDENCE_LEDGER = ledgerFile
  process.env.DSH_AUDIO_EVIDENCE_SECRET = 'p30-test-secret'
  try {
    const hash = 'b'.repeat(64)
    const tok = _recordAudioAnalyzerEvidence({ bpm: 120, source: 'audio-analyzer', durationSec: 6, contentHash: hash })
    const okRes = evidenceTrust.verifyRuntimeAudioEvidence(tok, { bpm: 120, durationSec: 6 })
    assert.equal(okRes.ok, true)
    assert.equal(okRes.ledgerIntegrity, 'ok')

    // Tamper with persisted file (flip bpm without recomputing MAC)
    const raw = JSON.parse(readFileSync(ledgerFile, 'utf8'))
    raw.entries[tok].bpm = 999
    writeFileSync(ledgerFile, JSON.stringify(raw), 'utf8')

    const tamperedRes = evidenceTrust.verifyRuntimeAudioEvidence(tok, { bpm: 120, durationSec: 6 })
    assert.equal(tamperedRes.ok, false)
    assert.equal(tamperedRes.reason, 'ledger-integrity-tampered')
    assert.equal(tamperedRes.ledgerTampered, true)
    assert.equal(evidenceTrust.getAudioLedgerIntegrity(), 'tampered')
  } finally {
    if (prevEnv === undefined) delete process.env.DSH_AUDIO_EVIDENCE_LEDGER
    else process.env.DSH_AUDIO_EVIDENCE_LEDGER = prevEnv
    if (prevSec === undefined) delete process.env.DSH_AUDIO_EVIDENCE_SECRET
    else process.env.DSH_AUDIO_EVIDENCE_SECRET = prevSec
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase30 [4]: _validatePngBuffer rejects real solid-color PNG and accepts varied PNG', async () => {
  const { _validatePngBuffer } = await import('../lib/kinetic-primitives.js')
  const solidPng = makeTestPng(16, 16, () => [200, 200, 200])
  const zeroPng = makeTestPng(16, 16, () => [0, 0, 0])
  const variedPng = makeTestPng(16, 16, (x, y) => [x * 16, y * 16, (x + y) * 8])

  const rSolid = _validatePngBuffer(solidPng)
  assert.equal(rSolid.valid, false)
  assert.equal(rSolid.reason, 'solid-color-image')

  const rZero = _validatePngBuffer(zeroPng)
  assert.equal(rZero.valid, false)
  assert.equal(rZero.reason, 'all-zero-pixels')

  const rVaried = _validatePngBuffer(variedPng)
  assert.equal(rVaried.valid, true)
  assert.ok(rVaried.pixelVariance > 100)
})

test('phase30 [5]: render-and-audit-tools registrar extracts 24 tools & setup-tools reports 4 codeChecks', async () => {
  const tools = registerRenderAndAuditTools({
    makeTool: (name) => ({ name }),
    str: {}, obj: {}, arr: {}, strArr: {},
    store: {}, activeConfig: {}, dataRoot: '/tmp',
    rendererRegistry: new Map(), renderScheduler: {}, schedulerReady: async () => {},
    createRenderJob: () => {}, evaluateRenderJobQuality: () => {}, approveRenderJobRelease: () => {},
    transitionRenderJob: () => {}, listRenderJobs: () => {}, createRenderManifest: () => {},
    summarizeRenderProgress: () => {}, createRenderExecutor: () => {},
    resolveConfiguredRenderRoot: () => '/tmp', resolvePath: (...a) => a.join('/'),
    relativePath: () => '', isAbsolutePath: () => false,
    auditHtmlSceneLayout: () => {}, buildMediaQualityReport: () => {},
  })
  assert.equal(tools.length, 24)
  assert.ok(tools.some(t => t.name === 'creative_pre_render_audit'))
  assert.ok(tools.some(t => t.name === 'creative_studio_render_hub'))
  assert.ok(tools.some(t => t.name === 'creative_render_execute'))

  const setupTools = registerSetupTools({
    makeTool: (name, _desc, _s, _req, handler) => ({ name, handler }),
    str: {}, obj: {}, ctx: {}, store: { readSettings: async () => null }, activeConfig: {},
    dispatcher: {}, applyConfigUpdate: async () => {}, setupStatus: () => ({}),
    diagnoseEnvironment: async () => ({
      binaries: { ffmpeg: { available: true }, ffprobe: { available: true }, chromium: { available: true, path: '/usr/bin/chromium' } },
      mediaRoots: [],
      rendererAdapter: { configured: false, detectedBinary: '/usr/bin/chromium' },
      routingSummary: { configured: 0, total: 5 },
    }),
    SETUP_PROFILES: {}, normalizeSetup: () => ({}),
    getToolRegistrationReport: () => ({ registrationComplete: true }),
    getWebUiStatus: () => ({}),
  })
  const diagTool = setupTools.find(t => t.name === 'creative_setup_diagnose')
  const res = await diagTool.handler({})
  assert.equal(res.diagnosticsSummary.codeReadyCount, 4)
  assert.equal(res.diagnosticsSummary.codeTotalCount, 4)
  assert.equal(res.diagnosticsSummary.codeChecks.chromium, true)
  assert.ok(res.diagnosticsSummary.howToFix.some(x => x.item === 'mediaRoots'))
  assert.ok(res.diagnosticsSummary.howToFix.some(x => x.item === 'rendererAdapter'))
  assert.ok(res.diagnosticsSummary.howToFix.some(x => x.item === 'aiRouting'))
})
