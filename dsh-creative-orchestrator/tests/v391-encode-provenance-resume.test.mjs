import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  ENCODE_PROFILES,
  sanitizeEncodeParam,
  validateEncodeProfile,
  validateEncodeProfileSet,
  buildProvenanceManifest,
  validateProvenanceManifest,
  mergeRanges,
  buildResumePlan,
} from '../lib/encode-provenance-resume.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORCH_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(ORCH_ROOT, '..')
const VALID_HASH = 'sha256:' + 'a'.repeat(64)

test('v3.0.91 header notice, offline safety & param sanitization', () => {
  const src = fs.readFileSync(path.join(ORCH_ROOT, 'lib/encode-provenance-resume.js'), 'utf8')
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.doesNotMatch(src, /\bfetch\s*\(/)
  assert.doesNotMatch(src, /child_process/)
  assert.doesNotMatch(src, /https?:\/\//)
  assert.equal(sanitizeEncodeParam('a<b>;javascript:c\0'), 'abc')
})

test('v3.0.91 five-tier encode profiles & negative validations', () => {
  const setOk = validateEncodeProfileSet(ENCODE_PROFILES)
  assert.equal(setOk.ok, true, setOk.violations.join('; '))
  assert.equal(setOk.execute, false)

  const badSingle = validateEncodeProfile({
    id: 'broken',
    crfOrBitrate: 99,
    preset: 'turbo-invalid',
    pixFmt: 'rgb24',
    audioLufs: -8,
    truePeakDbtp: 0.5,
  })
  assert.equal(badSingle.ok, false)
  assert.equal(badSingle.violations.length, 5)

  const badSet = validateEncodeProfileSet({
    ...ENCODE_PROFILES,
    proxy: { ...ENCODE_PROFILES.proxy, targetBitrateMbps: 50 },
  })
  assert.equal(badSet.ok, false)
  assert.ok(badSet.violations.some((v) => /proxy bitrate/i.test(v)))
})

test('v3.0.91 AI provenance / C2PA-style manifest positive & negative cases', () => {
  const good = buildProvenanceManifest({
    title: 'demo-video',
    createdAt: '2026-12-29T12:00:00Z',
    aiDisclosure: 'Visual layout generated with AI assistance.',
    ingredients: [{ hash: VALID_HASH, role: 'source' }],
    assertions: [{ label: 'dsh.ai_disclosure', data: { assisted: true } }],
    signatureStatus: 'unsigned',
  })
  const ok = validateProvenanceManifest(good)
  assert.equal(ok.ok, true, ok.violations.join('; '))
  assert.equal(ok.cryptographicSigningPerformed, false)

  const fakeSigned = validateProvenanceManifest({ ...good, signatureStatus: 'signed' })
  assert.equal(fakeSigned.ok, false)
  assert.ok(fakeSigned.violations.some((v) => /signed/i.test(v)))

  const bad = validateProvenanceManifest(buildProvenanceManifest({
    aiDisclosure: '',
    ingredients: [{ hash: 'md5:1234', role: 'source' }],
    assertions: [{ label: 'unknown.assertion', data: {} }],
    signatureStatus: 'unsigned',
  }))
  assert.equal(bad.ok, false)
  assert.equal(bad.violations.length, 3)
})

test('v3.0.91 checkpoint range merge, paramsHash drift block & resume planning', () => {
  const m = mergeRanges([[0, 4], [3, 6], [7, 9], [15, 18]])
  assert.deepEqual(m.merged, [[0, 9], [15, 18]])
  assert.equal(m.hadOverlap, true)

  const nowMs = Date.parse('2026-12-29T12:00:00Z')
  const cp = {
    jobId: 'job-1',
    totalFrames: 20,
    doneRanges: [[0, 9], [15, 19]],
    badFrames: [4, 16],
    paramsHash: 'hash-v1',
    createdAt: '2026-12-29T10:00:00Z',
  }
  const okPlan = buildResumePlan(cp, { expectedParamsHash: 'hash-v1', nowMs })
  assert.equal(okPlan.ok, true)
  assert.equal(okPlan.execute, false)
  assert.equal(okPlan.stale, false)
  assert.deepEqual(okPlan.framesToRender, [4, 10, 11, 12, 13, 14, 16])

  const drift = buildResumePlan(cp, { expectedParamsHash: 'hash-v2', nowMs })
  assert.equal(drift.ok, false)
  assert.ok(drift.violations.some((v) => /paramsHash/i.test(v)))

  const stalePlan = buildResumePlan(
    { ...cp, createdAt: '2026-12-01T00:00:00Z' },
    { expectedParamsHash: 'hash-v1', nowMs },
  )
  assert.equal(stalePlan.ok, true)
  assert.equal(stalePlan.stale, true)
  assert.ok(stalePlan.warnings.length >= 1)
})

test('v3.0.91 dashboard panel, solid CSS slice (no gradients), mirrors, script placement & mock-DOM smoke', () => {
  const dash = fs.readFileSync(path.join(ORCH_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const mirror = fs.readFileSync(path.join(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(Buffer.compare(Buffer.from(dash), Buffer.from(mirror)), 0)
  assert.match(dash, /id="encodeProvenanceResumePanel"/)
  assert.match(dash, /id="eprProfilesGrid"/)
  assert.match(dash, /id="eprGatesGrid"/)
  assert.doesNotMatch(dash, /https?:\/\/(?:cdn|unpkg|jsdelivr|fonts\.googleapis|cdnjs)/i)

  const cssStart = dash.indexOf('/* v3.0.91 encode-provenance-resume */')
  const cssEnd = dash.indexOf('/* v3.0.90 kinetic-audio-color */', cssStart)
  assert.ok(cssStart > 0 && cssEnd > cssStart, 'v3.0.91 CSS marker must appear before v3.0.90 marker')
  const newCss = dash.slice(cssStart, cssEnd)
  assert.doesNotMatch(newCss, /(?:linear|radial|conic)-gradient\s*\(/i)

  const scriptMarker = '// v3.0.91 Encode / Provenance / Resume'
  const idxScript = dash.indexOf(scriptMarker)
  const lastBody = dash.lastIndexOf('</body>')
  assert.ok(idxScript > 0 && idxScript < lastBody)
  assert.ok(lastBody > dash.length - 30)
  assert.ok(dash.indexOf("fitScript + '</body>'") < idxScript)

  const openTag = dash.lastIndexOf('<script>', idxScript)
  const closeTag = dash.indexOf('</script>', idxScript)
  const code = dash.slice(openTag + '<script>'.length, closeTag)
  assert.equal(code.includes('</body>'), false)

  const els = new Map()
  const makeEl = (id = '') => ({
    id,
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) { this.children.push(child); this.firstChild = this.children[0] || null },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); this.firstChild = this.children[0] || null },
  })
  els.set('eprProfilesGrid', makeEl('eprProfilesGrid'))
  els.set('eprGatesGrid', makeEl('eprGatesGrid'))
  const win = {}
  vm.runInNewContext(code, {
    window: win,
    document: { getElementById: (id) => els.get(id) || null, createElement: () => makeEl() },
    setTimeout: () => 0,
  })
  assert.equal(typeof win.__dshRenderEncodeProvenanceResume, 'function')
  win.__dshRenderEncodeProvenanceResume()
  assert.equal(els.get('eprProfilesGrid').children.length, 5)
  assert.equal(els.get('eprGatesGrid').children.length, 2)
})
