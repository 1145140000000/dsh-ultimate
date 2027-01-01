import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  REQUIRED_STEMS,
  REPAIR_TYPES,
  DEFAULT_STEM_PLAN,
  DEFAULT_MASTERING_CHAIN,
  DEFAULT_RELIGHT_PLAN,
  DEFAULT_RELIGHT_BACKENDS,
  DEFAULT_VIDEO_REPAIR_PLAN,
  sanitizeRepairParam,
  validateStemSeparationPlan,
  validateMasteringChain,
  validateRelightPlan,
  selectRelightFallback,
  validateVideoRepairPlan,
} from '../lib/audio-relight-repair.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

test('v3.0.97 clean-room notice & sanitizeRepairParam', async () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator/lib/audio-relight-repair.js'),
    'utf8',
  )
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.equal(sanitizeRepairParam('<script>javascript:alert(1)</script>;{url(x)}'), 'scriptalert(1)/scriptx)')
  assert.equal(sanitizeRepairParam('d'.repeat(200), 14).length, 14)
})

test('v3.0.97 stem separation & mastering chain validation with honest not_evaluated', async () => {
  assert.deepEqual([...REQUIRED_STEMS], ['vocals', 'drums', 'bass', 'other'])
  assert.equal(validateStemSeparationPlan(DEFAULT_STEM_PLAN).valid, true)

  const missingStem = validateStemSeparationPlan({
    ...DEFAULT_STEM_PLAN,
    stems: ['vocals', 'drums'],
  })
  assert.equal(missingStem.valid, false)
  assert.deepEqual(missingStem.missingStems, ['bass', 'other'])

  const badBackend = validateStemSeparationPlan({
    stems: [...REQUIRED_STEMS],
    backend: { name: 'sep-x', license: 'unknown', weightsBundled: true },
  })
  assert.equal(badBackend.valid, false)
  assert.ok(badBackend.violations.some((v) => v.reason === 'unknown_or_missing_license'))
  assert.ok(badBackend.violations.some((v) => v.reason === 'weights_must_not_be_bundled'))

  const okMaster = validateMasteringChain(DEFAULT_MASTERING_CHAIN)
  assert.equal(okMaster.valid, true)
  assert.equal(okMaster.loudnessStatus, 'pass')
  assert.equal(okMaster.phaseMonoStatus, 'compatible')

  const failMaster = validateMasteringChain({
    eq: { gainDb: 15 },
    compressor: { ratio: 0.5 },
    limiter: { ceilingDb: 0.2 },
    measuredLufs: -9.5,
    measuredTruePeakDb: 0.1,
    phaseCorrelation: -0.4,
  })
  assert.equal(failMaster.valid, false)
  assert.equal(failMaster.loudnessStatus, 'fail')
  assert.equal(failMaster.phaseMonoStatus, 'phase_warning')

  const notEvalMaster = validateMasteringChain({
    eq: { gainDb: 0 },
    compressor: { ratio: 2 },
    limiter: { ceilingDb: -1.0 },
  })
  assert.equal(notEvalMaster.valid, true)
  assert.equal(notEvalMaster.loudnessStatus, 'not_evaluated')
  assert.equal(notEvalMaster.phaseMonoStatus, 'not_evaluated')
})

test('v3.0.97 relight plan, original-light consistency & explicit backend fallback', async () => {
  assert.equal(validateRelightPlan(DEFAULT_RELIGHT_PLAN).valid, true)

  const badRelight = validateRelightPlan({
    light: { directionDeg: 400, elevationDeg: 100, colorTempK: 500, intensity: 12 },
    volumetric: { enabled: true, intensity: 2 },
    softness: -0.1,
    originalLightConsistency: { directionMatch: false, colorTempMatch: true, shadowMatch: false },
  })
  assert.equal(badRelight.valid, false)
  assert.deepEqual(badRelight.failedChecks, ['directionMatch', 'shadowMatch'])

  const primary = selectRelightFallback(DEFAULT_RELIGHT_BACKENDS, {
    'relight-primary-plan': true,
    'relight-backup-plan': true,
  })
  assert.equal(primary.status, 'primary')
  assert.equal(primary.downgraded, false)

  const fallback = selectRelightFallback(DEFAULT_RELIGHT_BACKENDS, {
    'relight-primary-plan': false,
    'relight-backup-plan': true,
  })
  assert.equal(fallback.status, 'downgraded')
  assert.equal(fallback.downgraded, true)
  assert.equal(fallback.selected.name, 'relight-backup-plan')
  assert.match(fallback.reason, /fallback_to_relight-backup-plan/)

  const unlic = selectRelightFallback(
    [{ name: 'bad', license: 'unknown', weightsBundled: false }],
    { bad: true },
  )
  assert.equal(unlic.status, 'unavailable')
  assert.equal(unlic.selected, null)
  assert.equal(unlic.downgraded, true)
})

test('v3.0.97 video repair allowlist, mask regions, badSegments, preserveOriginal & flicker not_evaluated', async () => {
  assert.deepEqual([...REPAIR_TYPES], ['denoise', 'deblur', 'inpaint', 'stabilize'])

  const ok = validateVideoRepairPlan(DEFAULT_VIDEO_REPAIR_PLAN)
  assert.equal(ok.valid, true)
  assert.equal(ok.flickerStatus, 'not_evaluated')
  assert.equal(ok.preserveOriginal, true)
  assert.equal(ok.comparePreview, true)

  const bad = validateVideoRepairPlan({
    repairType: 'inpaint',
    regions: [],
    badSegments: [{ startSec: 5, endSec: 3 }],
    preserveOriginal: false,
    comparePreview: false,
    flickerScore: 0.22,
  })
  assert.equal(bad.valid, false)
  assert.equal(bad.flickerStatus, 'evaluated')
  const fields = bad.violations.map((v) => v.field)
  assert.ok(fields.includes('regions'))
  assert.ok(fields.includes('badSegments'))
  assert.ok(fields.includes('preserveOriginal'))
  assert.ok(fields.includes('comparePreview'))

  const badType = validateVideoRepairPlan({ ...DEFAULT_VIDEO_REPAIR_PLAN, repairType: 'upscale' })
  assert.equal(badType.valid, false)
  assert.ok(badType.violations.some((v) => v.reason === 'repair_type_not_allowlisted'))
})

test('v3.0.97 dashboard panel, solid CSS slice (no gradients, before v96), mirrors, script placement & mock-DOM smoke', async () => {
  const dashPath = path.join(ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html')
  const mirrorPath = path.join(ROOT, 'ui/production-dashboard.html')
  const html = fs.readFileSync(dashPath, 'utf8')
  const mirror = fs.readFileSync(mirrorPath, 'utf8')

  assert.equal(html, mirror, 'dual production-dashboard.html mirrors must be byte-identical')
  const panelTpl = await assertPanelTemplate('audioRelightRepairPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  const cssStart = panelsCss.indexOf('/* v3.0.97 audio-relight-repair */')
  const cssEnd = panelsCss.indexOf('/* v3.0.96 mocap-3dgs-tracking */')
  assert.ok(cssStart !== -1 && cssEnd !== -1 && cssStart < cssEnd, 'v3.0.97 CSS must strictly precede v3.0.96 marker')
  const cssSlice = panelsCss.slice(cssStart, cssEnd)
  assert.doesNotMatch(cssSlice, /linear-gradient|radial-gradient|conic-gradient/i, 'v3.0.97 CSS must not use gradients')

  assert.doesNotMatch(html, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com)/i, 'no external CDN')

  const lastBodyClose = html.lastIndexOf('</body>')
  // GPT r32: slice by Core module boundary, not next version marker (none after v93; old slice ran to EOF)
  const moduleMarker = '/* --- Core module #17 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #17 marker')
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const scriptBody = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.ok(scriptBody.includes("document.getElementById('audioRelightRepairPanel')"), 'module #17 must resolve audioRelightRepairPanel')
  assert.ok(!scriptBody.includes('</body>'), 'injected script must not contain </body>')
  assert.doesNotMatch(scriptBody, /\.innerHTML\b/, 'v3.0.97 script must use pure DOM textContent')
  assert.match(scriptBody, /\.textContent\s*=/, 'v3.0.97 script must assign text through textContent')

  // Mock-DOM smoke test
  const elements = new Map()
  const makeEl = (id, tag = 'div') => {
    const el = {
      id,
      tagName: tag.toUpperCase(),
      value: id === 'arrLufsInput' ? '-14.2' : id === 'arrColorTemp' ? '5600' : id === 'arrRepairType' ? 'denoise' : '',
      checked: id !== 'arrNoMeasure',
      textContent: '',
      className: '',
      children: [],
      listeners: {},
      appendChild(child) {
        this.children.push(child)
        return child
      },
      replaceChildren(...nodes) {
        this.children = nodes
      },
      addEventListener(type, fn) {
        this.listeners[type] = fn
      },
    }
    if (id) elements.set(id, el)
    return el
  }

  for (const id of [
    'audioRelightRepairPanel',
    'arrLufsInput',
    'arrNoMeasure',
    'arrAudioList',
    'arrAudioBadge',
    'arrAudioNote',
    'arrColorTemp',
    'arrPrimaryAvail',
    'arrRelightList',
    'arrRelightBadge',
    'arrRelightNote',
    'arrRepairType',
    'arrPreserveOrig',
    'arrRepairList',
    'arrRepairBadge',
    'arrRepairNote',
  ]) {
    makeEl(id)
  }

  const sandbox = {
    __dshRun: (moduleNumber, fn) => fn(),
    document: {
      getElementById: (id) => elements.get(id) || null,
      createElement: (tag) => makeEl('', tag),
    },
    Number,
    String,
    Boolean,
    Math,
  }
  vm.runInNewContext(scriptBody, sandbox)

  assert.equal(elements.get('arrAudioList').children.length, 4)
  assert.match(elements.get('arrAudioBadge').textContent, /-14 LUFS/)
  assert.match(elements.get('arrRelightBadge').textContent, /主后端就绪/)
  assert.match(elements.get('arrRepairBadge').textContent, /not_evaluated/)

  // Toggle no measurement
  elements.get('arrNoMeasure').checked = true
  elements.get('arrNoMeasure').listeners.change()
  assert.match(elements.get('arrAudioBadge').textContent, /not_evaluated/)

  // Toggle relight downgrade
  elements.get('arrPrimaryAvail').checked = false
  elements.get('arrPrimaryAvail').listeners.change()
  assert.match(elements.get('arrRelightBadge').textContent, /已降级/)
  assert.match(elements.get('arrRelightNote').textContent, /downgraded: true/)
})
