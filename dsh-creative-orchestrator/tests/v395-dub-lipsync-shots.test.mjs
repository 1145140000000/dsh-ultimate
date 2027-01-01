import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  LIPSYNC_TASKS,
  DEFAULT_LIPSYNC_BACKENDS,
  DEFAULT_SHOT_CASCADE_STAGES,
  sanitizeDubParam,
  planDubIsochrony,
  validateLipsyncBackend,
  selectLipsyncFallback,
  buildShotCascadePlan,
  filterShotCuts,
} from '../lib/dub-lipsync-shots.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

test('v3.0.95 clean-room notice & sanitizeDubParam', async () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator/lib/dub-lipsync-shots.js'),
    'utf8',
  )
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.equal(sanitizeDubParam('<script>javascript:alert(1)</script>;{url(x)}'), 'scriptalert(1)/scriptx)')
  assert.equal(sanitizeDubParam('b'.repeat(200), 12).length, 12)
})

test('v3.0.95 dubbing isochrony ok/adjust/rewrite, pausePlan, splitSuggestion & missing rate not_evaluated', async () => {
  const okRes = planDubIsochrony({
    srcText: 'Hello',
    tgtText: '你好世界',
    srcDurSec: 1.0,
    speakingRateCps: 4.0,
  })
  assert.equal(okRes.status, 'evaluated')
  assert.equal(okRes.grade, 'ok')
  assert.equal(okRes.ratio, 1.0)
  assert.equal(okRes.splitSuggestion, null)

  const adjustRes = planDubIsochrony({
    srcText: 'Short',
    tgtText: '你好啊',
    srcDurSec: 1.0,
    speakingRateCps: 4.0,
  })
  assert.equal(adjustRes.status, 'evaluated')
  assert.equal(adjustRes.grade, 'adjust')
  assert.equal(adjustRes.ratio, 0.75)
  assert.equal(adjustRes.pausePlan.needed, true)
  assert.equal(adjustRes.pausePlan.slots.length, 3)

  const rewriteRes = planDubIsochrony({
    srcText: 'Hi',
    tgtText: '欢迎你回来继续体验这套工作流',
    srcDurSec: 1.2,
    speakingRateCps: 4.0,
  })
  assert.equal(rewriteRes.status, 'evaluated')
  assert.equal(rewriteRes.grade, 'rewrite')
  assert.ok(rewriteRes.splitSuggestion && rewriteRes.splitSuggestion.recommended === true)
  assert.ok(rewriteRes.splitSuggestion.parts >= 2)

  const missingRate = planDubIsochrony({
    srcText: 'No sample',
    tgtText: '缺少语速样本',
    srcDurSec: 1.5,
  })
  assert.equal(missingRate.status, 'not_evaluated')
  assert.equal(missingRate.grade, 'not_evaluated')
  assert.equal(missingRate.ratio, null)
  assert.equal(missingRate.tgtEstDurSec, null)
})

test('v3.0.95 lipsync backend rejects unknown license & bundled weights, explicit fallback reason & ±40ms sync', async () => {
  assert.deepEqual([...LIPSYNC_TASKS], ['lipsync', 'avatar'])

  const valid = validateLipsyncBackend(DEFAULT_LIPSYNC_BACKENDS[0])
  assert.equal(valid.valid, true)
  assert.equal(valid.entry.weightsBundled, false)

  const badLic = validateLipsyncBackend({ ...DEFAULT_LIPSYNC_BACKENDS[0], license: 'unknown' })
  assert.equal(badLic.valid, false)
  assert.ok(badLic.violations.some((v) => v.reason === 'unknown_or_missing_license'))

  const badWeights = validateLipsyncBackend({ ...DEFAULT_LIPSYNC_BACKENDS[0], weightsBundled: true })
  assert.equal(badWeights.valid, false)
  assert.ok(badWeights.violations.some((v) => v.reason === 'weights_must_not_be_bundled'))

  const badTask = validateLipsyncBackend({ ...DEFAULT_LIPSYNC_BACKENDS[0], task: 'dubbing' })
  assert.equal(badTask.valid, false)
  assert.ok(badTask.violations.some((v) => v.reason === 'task_not_allowlisted'))

  const inSync = selectLipsyncFallback(
    DEFAULT_LIPSYNC_BACKENDS,
    { 'lipsync-primary-plan': true },
    { avOffsetMs: 35, lipSyncToleranceMs: 40 },
  )
  assert.equal(inSync.status, 'primary')
  assert.equal(inSync.downgraded, false)
  assert.equal(inSync.avSyncOk, true)
  assert.equal(inSync.avSyncStatus, 'in_sync')

  const fallbackOutOfSync = selectLipsyncFallback(
    DEFAULT_LIPSYNC_BACKENDS,
    { 'lipsync-primary-plan': false, 'avatar-backup-plan': true },
    { avOffsetMs: -55, lipSyncToleranceMs: 40 },
  )
  assert.equal(fallbackOutOfSync.status, 'downgraded')
  assert.equal(fallbackOutOfSync.downgraded, true)
  assert.equal(fallbackOutOfSync.selected.name, 'avatar-backup-plan')
  assert.match(fallbackOutOfSync.reason, /fallback_to_avatar-backup-plan/)
  assert.equal(fallbackOutOfSync.avSyncOk, false)
  assert.equal(fallbackOutOfSync.avSyncStatus, 'out_of_sync')

  const noOffset = selectLipsyncFallback(
    DEFAULT_LIPSYNC_BACKENDS,
    { 'lipsync-primary-plan': true },
    {},
  )
  assert.equal(noOffset.avSyncOk, null)
  assert.equal(noOffset.avSyncStatus, 'not_evaluated')
})

test('v3.0.95 3-tier shot cascade no silent downgrade, min duration filter & soft transition tagging', async () => {
  const full = buildShotCascadePlan(DEFAULT_SHOT_CASCADE_STAGES)
  assert.equal(full.status, 'full_cascade')
  assert.equal(full.degraded, false)
  assert.equal(full.activeStages.length, 3)

  const degraded = buildShotCascadePlan(DEFAULT_SHOT_CASCADE_STAGES, {
    availability: { fine: false },
  })
  assert.equal(degraded.status, 'degraded')
  assert.equal(degraded.degraded, true)
  assert.equal(degraded.degradedStages.length, 1)
  assert.equal(degraded.degradedStages[0].id, 'fine')
  assert.match(degraded.reason, /stage_fine_unavailable/)

  const filtered = filterShotCuts(
    [
      { timeSec: 0.0, transition: 'hard_cut' },
      { timeSec: 0.4, transition: 'hard_cut' },
      { timeSec: 2.0, transition: 'dissolve' },
      { timeSec: 4.5, transition: 'fade' },
    ],
    { minShotDurSec: 0.8 },
  )
  assert.equal(filtered.acceptedCount, 3)
  assert.equal(filtered.droppedCount, 1)
  assert.equal(filtered.softTransitionCount, 2)
  assert.equal(filtered.dropped[0].reason, 'below_min_shot_dur')
  assert.equal(filtered.accepted[1].isSoftTransition, true)
  assert.equal(filtered.accepted[1].transitionType, 'dissolve')
  assert.equal(filtered.accepted[2].isSoftTransition, true)
  assert.equal(filtered.accepted[2].transitionType, 'fade')
})

test('v3.0.95 dashboard panel, solid CSS slice (no gradients, before v94), mirrors, script placement & mock-DOM smoke', async () => {
  const dashPath = path.join(ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html')
  const mirrorPath = path.join(ROOT, 'ui/production-dashboard.html')
  const html = fs.readFileSync(dashPath, 'utf8')
  const mirror = fs.readFileSync(mirrorPath, 'utf8')

  assert.equal(html, mirror, 'dual production-dashboard.html mirrors must be byte-identical')
  const panelTpl = await assertPanelTemplate('dubLipsyncShotsPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  const cssStart = panelsCss.indexOf('/* v3.0.95 dub-lipsync-shots */')
  const cssEnd = panelsCss.indexOf('/* v3.0.94 gen-consistency-matting */')
  assert.ok(cssStart !== -1 && cssEnd !== -1 && cssStart < cssEnd, 'v3.0.95 CSS must strictly precede v3.0.94 marker')
  const cssSlice = panelsCss.slice(cssStart, cssEnd)
  assert.doesNotMatch(cssSlice, /linear-gradient|radial-gradient|conic-gradient/i, 'v3.0.95 CSS must not use gradients')

  assert.doesNotMatch(html, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com)/i, 'no external CDN')

  const lastBodyClose = html.lastIndexOf('</body>')
  // GPT r32: slice by Core module boundary, not next version marker (none after v93; old slice ran to EOF)
  const moduleMarker = '/* --- Core module #15 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #15 marker')
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const scriptBody = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.ok(scriptBody.includes("document.getElementById('dubLipsyncShotsPanel')"), 'module #15 must resolve dubLipsyncShotsPanel')
  assert.ok(!scriptBody.includes('</body>'), 'injected script must not contain </body>')
  assert.doesNotMatch(scriptBody, /\.innerHTML\b/, 'v3.0.95 script must use pure DOM textContent')
  assert.match(scriptBody, /\.textContent\s*=/, 'v3.0.95 script must assign text through textContent')

  // Mock-DOM smoke test
  const elements = new Map()
  const makeEl = (id, tag = 'div') => {
    const el = {
      id,
      tagName: tag.toUpperCase(),
      value: id === 'dlsRateCps' ? '4' : id === 'dlsAvOffset' ? '15' : id === 'dlsMinDur' ? '0.8' : '',
      checked: true,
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
    'dubLipsyncShotsPanel',
    'dlsRateCps',
    'dlsDubList',
    'dlsDubBadge',
    'dlsDubNote',
    'dlsPrimaryAvail',
    'dlsAvOffset',
    'dlsLipsyncList',
    'dlsLipsyncBadge',
    'dlsLipsyncNote',
    'dlsFineAvail',
    'dlsMinDur',
    'dlsCascadeList',
    'dlsCascadeBadge',
    'dlsCascadeNote',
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

  assert.equal(elements.get('dlsDubList').children.length, 3)
  assert.match(elements.get('dlsDubBadge').textContent, /重写 1/)
  assert.match(elements.get('dlsLipsyncBadge').textContent, /主后端 · 同步/)
  assert.match(elements.get('dlsCascadeBadge').textContent, /三档完整/)

  // Toggle lipsync downgrade
  elements.get('dlsPrimaryAvail').checked = false
  elements.get('dlsPrimaryAvail').listeners.change()
  assert.match(elements.get('dlsLipsyncBadge').textContent, /已降级/)
  assert.match(elements.get('dlsLipsyncNote').textContent, /downgraded: true/)

  // Toggle cascade degradation
  elements.get('dlsFineAvail').checked = false
  elements.get('dlsFineAvail').listeners.change()
  assert.match(elements.get('dlsCascadeBadge').textContent, /已降级/)
  assert.match(elements.get('dlsCascadeNote').textContent, /degradedStages/)
})
