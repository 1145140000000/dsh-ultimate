import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeKineticParam,
  validateKineticTypography,
  validateAudioReactiveMapping,
  validateLutColorGrade,
} from '../lib/kinetic-audio-color.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORCH_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(ORCH_ROOT, '..')

test('v3.0.90 header notice, offline safety & param sanitization', async () => {
  const src = fs.readFileSync(path.join(ORCH_ROOT, 'lib/kinetic-audio-color.js'), 'utf8')
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.doesNotMatch(src, /\bfetch\s*\(/)
  assert.doesNotMatch(src, /child_process/)
  assert.doesNotMatch(src, /https?:\/\//)
  assert.equal(sanitizeKineticParam('a<b>;javascript:c\0'), 'abc')
})

test('v3.0.90 kinetic typography frame-exact timing positive & negative cases', async () => {
  const ok = validateKineticTypography({
    fps: 30,
    words: [
      { text: '专注', startFrame: 0, durFrames: 18, easing: 'ease-out', exitFrames: 6 },
      { text: '节奏', startFrame: 18, durFrames: 12, easing: 'ease-out', exitFrames: 5 },
    ],
    voiceDurationSec: 1.0,
    accentFrames: 2, // 0.067s @ 30fps within [0.03, 0.1]
    driftPx: 0,
  })
  assert.equal(ok.ok, true, ok.violations.join('; '))
  assert.equal(ok.totalFrames, 30)
  assert.equal(ok.totalDurationSec, 1)

  const bad = validateKineticTypography({
    fps: 30,
    words: [
      { text: '词一', startFrame: 0, durFrames: 4, exitFrames: 3 }, // too short + exit > half
      { text: '词二', startFrame: 2, durFrames: 10 }, // overlap
    ],
    voiceDurationSec: 3.0, // misaligned
    accentFrames: 10, // > 0.1s
    driftPx: 2, // drift != 0
  })
  assert.equal(bad.ok, false)
  assert.ok(bad.violations.some((v) => /minWordFrames/i.test(v)))
  assert.ok(bad.violations.some((v) => /exitFrames/i.test(v)))
  assert.ok(bad.violations.some((v) => /overlap/i.test(v)))
  assert.ok(bad.violations.some((v) => /misaligned/i.test(v)))
  assert.ok(bad.violations.some((v) => /accentFrames/i.test(v)))
  assert.ok(bad.violations.some((v) => /driftPx/i.test(v)))
})

test('v3.0.90 audio-reactive mapping & photosensitivity caps', async () => {
  const notEval = validateAudioReactiveMapping({
    band: 'low',
    target: 'scale',
    gain: 1.1,
    smoothing: 0.4,
    clampMax: 1.2,
    flashHz: 2.0,
    deltaLuma: 0.15,
  })
  assert.equal(notEval.ok, true)
  assert.equal(notEval.status, 'not_evaluated')

  const evalOk = validateAudioReactiveMapping({
    band: 'mid',
    target: 'glow',
    gain: 1.0,
    smoothing: 0.5,
    clampMax: 1.0,
    audioFeatures: { rms: 0.35 },
  })
  assert.equal(evalOk.ok, true)
  assert.equal(evalOk.status, 'evaluated')

  const bad = validateAudioReactiveMapping({
    band: 'sub-unknown',
    target: 'spin',
    gain: 5.0,
    smoothing: 0.01,
    clampMax: 4.0,
    flashHz: 8.0,
    deltaLuma: 0.6,
    audioFeatures: { rms: 0.9 },
  })
  assert.equal(bad.ok, false)
  assert.equal(bad.status, 'failed')
  assert.ok(bad.violations.some((v) => /flashHz/i.test(v)))
  assert.ok(bad.violations.some((v) => /deltaLuma/i.test(v)))
  assert.ok(bad.violations.some((v) => /band/i.test(v)))
  assert.ok(bad.violations.some((v) => /target/i.test(v)))
})

test('v3.0.90 LUT / color grade metadata validation', async () => {
  const ok = validateLutColorGrade({
    name: 'film-warm-33',
    size: 33,
    license: 'MIT',
    inputColorSpace: 'ACES',
    outputColorSpace: 'Rec709',
    intensity: 0.7,
    skinToneProtected: true,
    gamutWarning: false,
  })
  assert.equal(ok.ok, true, ok.violations.join('; '))
  assert.equal(ok.warnings.length, 0)
  assert.equal(ok.pixelProcessed, false)

  const warn = validateLutColorGrade({
    name: 'punchy-33',
    size: 33,
    license: 'Apache-2.0',
    inputColorSpace: 'Rec2020',
    outputColorSpace: 'sRGB',
    intensity: 0.5,
    skinToneProtected: false,
    gamutWarning: true,
  })
  assert.equal(warn.ok, true)
  assert.equal(warn.warnings.length, 2)

  const bad = validateLutColorGrade({
    name: '',
    size: 8,
    license: 'unknown',
    inputColorSpace: 'sRGB',
    outputColorSpace: 'ACES',
    intensity: 1.5,
  })
  assert.equal(bad.ok, false)
  assert.ok(bad.violations.some((v) => /license/i.test(v)))
  assert.ok(bad.violations.some((v) => /gamut expansion/i.test(v)))
  assert.ok(bad.violations.some((v) => /intensity/i.test(v)))
})

test('v3.0.90 dashboard panel, solid CSS slice (no gradients), mirrors, script placement & mock-DOM smoke', async () => {
  const dash = fs.readFileSync(path.join(ORCH_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const mirror = fs.readFileSync(path.join(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(Buffer.compare(Buffer.from(dash), Buffer.from(mirror)), 0)
  const panelTpl = await assertPanelTemplate('kineticAudioColorPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const coreCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-core.css', import.meta.url)), 'utf8') // GPT r32: v89-v92 rules live in core.css
  assert.match(panelTpl, /id="kacCardGrid"/)
  assert.doesNotMatch(dash, /https?:\/\/(?:cdn|unpkg|jsdelivr|fonts\.googleapis|cdnjs)/i)

  // GPT r32: ordered range in core.css; end marker searched after start (markers repeat)
  const cssStart = coreCss.indexOf('/* v3.0.90 kinetic-audio-color */')
  const cssEnd = cssStart === -1 ? -1 : coreCss.indexOf('/* v3.0.89 Subtitle', cssStart)
  assert.ok(cssStart !== -1 && cssEnd > cssStart, 'v3.0.90 CSS marker boundary must exist in core.css')
  const newCss = coreCss.slice(cssStart, cssEnd)
  assert.match(newCss, /\.dsh-kac-/)
  assert.doesNotMatch(newCss, /(?:linear|radial|conic)-gradient\s*\(/i)

  const scriptMarker = '// v3.0.90 Kinetic Typography / Audio-Reactive / Color Grade'
  const idxScript = coreSrc.indexOf(scriptMarker)
  const lastBody = dash.lastIndexOf('</body>')
  assert.ok(idxScript > 0)
  assert.ok(lastBody > dash.length - 30)
  assert.ok(coreSrc.indexOf("fitScript + '</body>'") < idxScript)

  // GPT r32 module-boundary slice (marker slice included trailing __dshRun close)
  const moduleMarker = '/* --- Core module #10 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #10 marker')
  assert.ok(moduleStart < idxScript)
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const code = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.equal(code.includes('</body>'), false)

  const gridEl = {
    id: 'kacCardGrid',
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) { this.children.push(child); this.firstChild = this.children[0] || null },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); this.firstChild = this.children[0] || null },
  }
  const makeChild = () => ({
    className: '',
    textContent: '',
    children: [],
    appendChild(c) { this.children.push(c) },
  })
  const win = {}
  vm.runInNewContext(code, {
    __dshRun: (moduleNumber, fn) => fn(),
    window: win,
    document: { getElementById: (id) => (id === 'kacCardGrid' ? gridEl : null), createElement: makeChild },
    setTimeout: () => 0,
  })
  assert.equal(typeof win.__dshRenderKineticAudioColor, 'function')
  win.__dshRenderKineticAudioColor()
  assert.equal(gridEl.children.length, 3)
})
