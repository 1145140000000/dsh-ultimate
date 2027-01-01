import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  DEFAULT_TTS_VOICE,
  DEFAULT_MEDIA_ENTRIES,
  sanitizeTtsBeatParam,
  validateTtsVoice,
  planTtsLines,
  buildBeatGrid,
  snapCutsToBeats,
  filterOnsets,
  validateMediaLicenseEntry,
  buildAttributionManifest,
} from '../lib/tts-beat-license.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

test('v3.0.99 clean-room notice & sanitizeTtsBeatParam', async () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator/lib/tts-beat-license.js'),
    'utf8',
  )
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.equal(sanitizeTtsBeatParam('<script>javascript:alert(1)</script>;{url(x)}'), 'scriptalert(1)/scriptx)')
  assert.equal(sanitizeTtsBeatParam('f'.repeat(200), 12).length, 12)
})

test('v3.0.99 TTS voice unknown license / unconsented clone rejection, rate/pitch & not_evaluated', async () => {
  assert.equal(validateTtsVoice(DEFAULT_TTS_VOICE).valid, true)

  const badLic = validateTtsVoice({ ...DEFAULT_TTS_VOICE, license: 'unknown' })
  assert.equal(badLic.valid, false)
  assert.ok(badLic.violations.some((v) => v.reason === 'unknown_or_missing_license'))

  const badClone = validateTtsVoice({ ...DEFAULT_TTS_VOICE, isCloned: true, consentStatus: 'pending' })
  assert.equal(badClone.valid, false)
  assert.ok(badClone.violations.some((v) => v.reason === 'cloned_voice_requires_granted_consent'))

  const okClone = validateTtsVoice({ ...DEFAULT_TTS_VOICE, isCloned: true, consentStatus: 'granted' })
  assert.equal(okClone.valid, true)

  const planned = planTtsLines([{ text: '你好世界' }, { text: '欢迎使用' }], DEFAULT_TTS_VOICE, {
    rate: 1.0,
    pitchSemitones: 2,
    speakingRateCps: 4.0,
  })
  assert.equal(planned.valid, true)
  assert.equal(planned.status, 'evaluated')
  assert.equal(planned.totalDurSec, 2.0)
  assert.equal(planned.lines[0].subtitleAligned, true)

  const badParams = planTtsLines(['测试'], DEFAULT_TTS_VOICE, {
    rate: 3.0,
    pitchSemitones: 20,
    speakingRateCps: 4.0,
  })
  assert.equal(badParams.valid, false)
  assert.ok(badParams.violations.some((v) => v.field === 'rate'))
  assert.ok(badParams.violations.some((v) => v.field === 'pitchSemitones'))

  const noRate = planTtsLines(['缺少语速样本'], DEFAULT_TTS_VOICE, {})
  assert.equal(noRate.status, 'not_evaluated')
  assert.equal(noRate.lines[0].estDurSec, null)
})

test('v3.0.99 beat grid, cut snapping, 0.03-0.1s lead check, onset filtering & not_evaluated', async () => {
  const grid = buildBeatGrid({ bpm: 120, durationSec: 2.0 })
  assert.equal(grid.status, 'evaluated')
  assert.equal(grid.intervalSec, 0.5)
  assert.equal(grid.beatCount, 5)

  assert.equal(buildBeatGrid({}).status, 'not_evaluated')

  const snapped = snapCutsToBeats([{ timeSec: 0.48 }, { timeSec: 1.25 }], grid.beats, {
    toleranceMs: 60,
    leadTimeSec: 0.05,
  })
  assert.equal(snapped.status, 'evaluated')
  assert.equal(snapped.leadTimeOk, true)
  assert.equal(snapped.snapped[0].snapped, true)
  assert.equal(snapped.snapped[0].snappedSec, 0.45)
  assert.equal(snapped.snapped[1].snapped, false)

  const badLead = snapCutsToBeats([{ timeSec: 0.5 }], grid.beats, { leadTimeSec: 0.2 })
  assert.equal(badLead.leadTimeOk, false)

  const onsets = filterOnsets(
    [
      { timeSec: 0.1, strength: 0.2 },
      { timeSec: 0.5, strength: 0.8 },
      { timeSec: 0.55, strength: 0.9 },
      { timeSec: 1.0, strength: 0.7 },
    ],
    { minStrength: 0.35, minIntervalSec: 0.12 },
  )
  assert.equal(onsets.status, 'evaluated')
  assert.equal(onsets.accepted.length, 2)
  assert.equal(onsets.dropped.length, 2)

  assert.equal(filterOnsets(null).status, 'not_evaluated')
})

test('v3.0.99 media license grading, CC-BY attribution, font embedding & manifest generation', async () => {
  const manifest = buildAttributionManifest(DEFAULT_MEDIA_ENTRIES)
  assert.equal(manifest.valid, true)
  assert.equal(manifest.rejectedCount, 0)
  assert.ok(manifest.attributionCount >= 1)

  const missingAttr = validateMediaLicenseEntry({
    id: 'img-x',
    kind: 'image',
    license: 'CC-BY',
    attribution: '',
    commercialUse: true,
  })
  assert.equal(missingAttr.valid, false)
  assert.ok(missingAttr.violations.some((v) => v.reason === 'cc_by_requires_attribution'))

  const badFont = validateMediaLicenseEntry({
    id: 'font-x',
    kind: 'font',
    license: 'commercial',
    attribution: 'No Embed Font',
    commercialUse: true,
    fontEmbedAllowed: false,
  })
  assert.equal(badFont.valid, false)
  assert.ok(badFont.violations.some((v) => v.reason === 'font_embedding_not_permitted'))

  const unknownLic = validateMediaLicenseEntry({
    id: 'vid-x',
    kind: 'video',
    license: 'mystery',
    attribution: '',
    commercialUse: false,
  })
  assert.equal(unknownLic.valid, false)
  assert.ok(unknownLic.violations.some((v) => v.reason === 'unknown_or_unsupported_license'))
})

test('v3.0.99 dashboard panel, solid CSS slice (no gradients, before v98), mirrors, script placement & mock-DOM smoke', async () => {
  const dashPath = path.join(ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html')
  const mirrorPath = path.join(ROOT, 'ui/production-dashboard.html')
  const html = fs.readFileSync(dashPath, 'utf8')
  const mirror = fs.readFileSync(mirrorPath, 'utf8')

  assert.equal(html, mirror, 'dual production-dashboard.html mirrors must be byte-identical')
  const panelTpl = await assertPanelTemplate('ttsBeatLicensePanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  const cssStart = panelsCss.indexOf('/* v3.0.99 tts-beat-license */')
  const cssEnd = panelsCss.indexOf('/* v3.0.98 procedural-scene-sandbox */')
  assert.ok(cssStart !== -1 && cssEnd !== -1 && cssStart < cssEnd, 'v3.0.99 CSS must strictly precede v3.0.98 marker')
  const cssSlice = panelsCss.slice(cssStart, cssEnd)
  assert.doesNotMatch(cssSlice, /linear-gradient|radial-gradient|conic-gradient/i, 'v3.0.99 CSS must not use gradients')

  assert.doesNotMatch(html, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com)/i, 'no external CDN')

  const lastBodyClose = html.lastIndexOf('</body>')
  // GPT r32: slice by Core module boundary, not next version marker (none after v93; old slice ran to EOF)
  const moduleMarker = '/* --- Core module #19 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #19 marker')
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const scriptBody = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.ok(scriptBody.includes("document.getElementById('ttsBeatLicensePanel')"), 'module #19 must resolve ttsBeatLicensePanel')
  assert.ok(!scriptBody.includes('</body>'), 'injected script must not contain </body>')
  assert.doesNotMatch(scriptBody, /\.innerHTML\b/, 'v3.0.99 script must use pure DOM textContent')
  assert.match(scriptBody, /\.textContent\s*=/, 'v3.0.99 script must assign text through textContent')

  // Mock-DOM smoke test
  const elements = new Map()
  const makeEl = (id, tag = 'div') => {
    const el = {
      id,
      tagName: tag.toUpperCase(),
      value: id === 'tblBpmInput' ? '120' : id === 'tblLeadInput' ? '0.05' : '',
      checked: id !== 'tblClonedCheck',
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
    'ttsBeatLicensePanel',
    'tblClonedCheck',
    'tblConsentCheck',
    'tblTtsList',
    'tblTtsBadge',
    'tblTtsNote',
    'tblBpmInput',
    'tblLeadInput',
    'tblBeatList',
    'tblBeatBadge',
    'tblBeatNote',
    'tblCcByAttrCheck',
    'tblFontEmbedCheck',
    'tblLicenseList',
    'tblLicenseBadge',
    'tblLicenseNote',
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
  }
  vm.runInNewContext(scriptBody, sandbox)

  assert.equal(elements.get('tblTtsList').children.length, 4)
  assert.match(elements.get('tblTtsBadge').textContent, /授权通过/)
  assert.match(elements.get('tblBeatBadge').textContent, /120 BPM/)
  assert.match(elements.get('tblLicenseBadge').textContent, /全部合规/)

  // Unconsented clone rejection
  elements.get('tblClonedCheck').checked = true
  elements.get('tblConsentCheck').checked = false
  elements.get('tblConsentCheck').listeners.change()
  assert.match(elements.get('tblTtsBadge').textContent, /拒绝未授权克隆/)

  // Missing CC-BY attribution rejection
  elements.get('tblCcByAttrCheck').checked = false
  elements.get('tblCcByAttrCheck').listeners.change()
  assert.match(elements.get('tblLicenseBadge').textContent, /存在拒收项/)
})
