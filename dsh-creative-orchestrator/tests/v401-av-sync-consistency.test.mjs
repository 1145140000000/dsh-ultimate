import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  ALIGNMENT_STAGES,
  OFFSET_SIGN_CONVENTION,
  DEFAULT_AV_SYNC_PLAN,
  DEFAULT_CONSISTENCY_STAR_PLAN,
  sanitizeAvSyncParam,
  evaluateAvSyncAlignmentPlan,
  validateStarBranchConsistencyPlan,
} from '../lib/av-sync-consistency.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

test('v3.0.101 clean-room notice & sanitizeAvSyncParam', async () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator/lib/av-sync-consistency.js'),
    'utf8',
  )
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.equal(sanitizeAvSyncParam('<script>javascript:alert(1)</script>;{url(x)}'), 'scriptalert(1)/scriptx)')
  assert.equal(sanitizeAvSyncParam('h'.repeat(200), 12).length, 12)
})

test('v3.0.101 AV sync two-stage alignment, dual gates, 3-way drift & uneven auto-render block', async () => {
  assert.deepEqual([...ALIGNMENT_STAGES], ['multiband-onset-envelope', 'gcc-phat'])
  assert.equal(OFFSET_SIGN_CONVENTION, 'positive_means_audio_late_relative_to_video')

  const oneOffset = evaluateAvSyncAlignmentPlan(DEFAULT_AV_SYNC_PLAN)
  assert.equal(oneOffset.status, 'pass')
  assert.equal(oneOffset.flaggedRed, false)
  assert.equal(oneOffset.autoRenderAllowed, true)
  assert.equal(oneOffset.adjustTarget, 'audio-only')
  assert.equal(oneOffset.driftClass, 'one-offset')

  const steadyDrift = evaluateAvSyncAlignmentPlan({
    ...DEFAULT_AV_SYNC_PLAN,
    windows: [
      { timeSec: 0, offsetMs: 10 },
      { timeSec: 50, offsetMs: 25 },
      { timeSec: 100, offsetMs: 40 },
    ],
  })
  assert.equal(steadyDrift.status, 'pass')
  assert.equal(steadyDrift.driftClass, 'steady-drift')
  assert.equal(steadyDrift.ppm, 300)
  assert.equal(steadyDrift.autoRenderAllowed, true)

  const uneven = evaluateAvSyncAlignmentPlan({
    ...DEFAULT_AV_SYNC_PLAN,
    windows: [
      { timeSec: 0, offsetMs: 0 },
      { timeSec: 30, offsetMs: 45 },
      { timeSec: 60, offsetMs: 5 },
    ],
  })
  assert.equal(uneven.status, 'fail')
  assert.equal(uneven.flaggedRed, true)
  assert.equal(uneven.autoRenderAllowed, false)
  assert.equal(uneven.driftClass, 'uneven')

  const lowGate = evaluateAvSyncAlignmentPlan({
    ...DEFAULT_AV_SYNC_PLAN,
    correlation: 0.4,
    peakToSecondRatio: 1.1,
    lengthRatio: 1.5,
  })
  assert.equal(lowGate.status, 'fail')
  assert.equal(lowGate.flaggedRed, true)
  assert.ok(lowGate.lengthPenalty > 0)

  const missing = evaluateAvSyncAlignmentPlan({})
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.autoRenderAllowed, false)
  assert.equal(missing.driftClass, 'not_evaluated')
})

test('v3.0.101 star-branch consistency, no chaining, still review gate, consent & vendor cap', async () => {
  const ok = validateStarBranchConsistencyPlan(DEFAULT_CONSISTENCY_STAR_PLAN)
  assert.equal(ok.valid, true)
  assert.equal(ok.flaggedRedShots.length, 0)
  assert.equal(ok.shots[1].identityStatus, 'not_evaluated')

  const chained = validateStarBranchConsistencyPlan({
    ...DEFAULT_CONSISTENCY_STAR_PLAN,
    stillReviewApproved: false,
    realPersonRef: { isRealPerson: true, consentStatus: 'missing' },
    shots: [
      { shotId: 'S01', sourceAnchorId: 'plate-hero-front', identityScore: 0.5 },
      { shotId: 'S02', sourceAnchorId: 'S01', identityScore: 0.9 },
    ],
  })
  assert.equal(chained.valid, false)
  assert.ok(chained.flaggedRedShots.includes('S01'))
  assert.ok(chained.flaggedRedShots.includes('S02'))
  const reasons = chained.violations.map((v) => v.reason)
  assert.ok(reasons.some((r) => r.startsWith('chained_reference_forbidden:S02->S01')))
  assert.ok(reasons.includes('still_frame_review_required'))
  assert.ok(reasons.includes('real_person_requires_granted_consent'))

  const overCap = validateStarBranchConsistencyPlan({
    ...DEFAULT_CONSISTENCY_STAR_PLAN,
    vendor: 'vendor-gamma',
    characterPlates: [
      { plateId: 'p1', hash: 'sha256:' + 'a'.repeat(64) },
      { plateId: 'p2', hash: 'sha256:' + 'b'.repeat(64) },
      { plateId: 'p3', hash: 'sha256:' + 'c'.repeat(64) },
    ],
  })
  assert.equal(overCap.valid, false)
  assert.ok(overCap.violations.some((v) => v.reason.startsWith('exceeds_vendor_ref_cap:3>2')))
})

test('v3.0.101 dashboard panel, solid CSS slice (no gradients, before v100), mirrors, script placement & mock-DOM smoke', async () => {
  const dashPath = path.join(ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html')
  const mirrorPath = path.join(ROOT, 'ui/production-dashboard.html')
  const html = fs.readFileSync(dashPath, 'utf8')
  const mirror = fs.readFileSync(mirrorPath, 'utf8')

  assert.equal(html, mirror, 'dual production-dashboard.html mirrors must be byte-identical')
  const panelTpl = await assertPanelTemplate('avSyncConsistencyPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  const cssStart = panelsCss.indexOf('/* v3.0.101 av-sync-consistency */')
  const cssEnd = panelsCss.indexOf('/* v3.0.100 karaoke-color-search */')
  assert.ok(cssStart !== -1 && cssEnd !== -1 && cssStart < cssEnd, 'v3.0.101 CSS must strictly precede v3.0.100 marker')
  const cssSlice = panelsCss.slice(cssStart, cssEnd)
  assert.doesNotMatch(cssSlice, /linear-gradient|radial-gradient|conic-gradient/i, 'v3.0.101 CSS must not use gradients')

  assert.doesNotMatch(html, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com)/i, 'no external CDN')

  const lastBodyClose = html.lastIndexOf('</body>')
  // GPT r32: slice by Core module boundary, not next version marker (none after v93; old slice ran to EOF)
  const moduleMarker = '/* --- Core module #21 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #21 marker')
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const scriptBody = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.ok(scriptBody.includes("document.getElementById('avSyncConsistencyPanel')"), 'module #21 must resolve avSyncConsistencyPanel')
  assert.ok(!scriptBody.includes('</body>'), 'injected script must not contain </body>')
  assert.doesNotMatch(scriptBody, /\.innerHTML\b/, 'v3.0.101 script must use pure DOM textContent')
  assert.match(scriptBody, /\.textContent\s*=/, 'v3.0.101 script must assign text through textContent')

  // Mock-DOM smoke test
  const elements = new Map()
  const makeEl = (id, tag = 'div') => {
    const el = {
      id,
      tagName: tag.toUpperCase(),
      value: id === 'ascDriftSelect' ? 'one-offset' : '',
      checked: id === 'ascStillApproved',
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
    'avSyncConsistencyPanel',
    'ascDriftSelect',
    'ascSyncList',
    'ascSyncBadge',
    'ascSyncNote',
    'ascStillApproved',
    'ascSimulateChain',
    'ascStarList',
    'ascStarBadge',
    'ascStarNote',
  ]) {
    makeEl(id)
  }

  const sandbox = {
    __dshRun: (moduleNumber, fn) => fn(),
    document: {
      getElementById: (id) => elements.get(id) || null,
      createElement: (tag) => makeEl('', tag),
    },
    String,
    Boolean,
  }
  vm.runInNewContext(scriptBody, sandbox)

  assert.equal(elements.get('ascSyncList').children.length, 4)
  assert.match(elements.get('ascSyncBadge').textContent, /one-offset/)
  assert.match(elements.get('ascStarBadge').textContent, /星型合规/)

  // uneven drift -> red block
  elements.get('ascDriftSelect').value = 'uneven'
  elements.get('ascDriftSelect').listeners.change()
  assert.match(elements.get('ascSyncBadge').textContent, /标红阻断/)

  // chained ref -> reject
  elements.get('ascSimulateChain').checked = true
  elements.get('ascSimulateChain').listeners.change()
  assert.match(elements.get('ascStarBadge').textContent, /链式引用拒收/)
})
