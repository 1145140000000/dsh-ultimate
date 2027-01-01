import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  CONTINUITY_KEYS,
  DEPTH_MATTING_TASKS,
  DEFAULT_CHROMA_KEY_SPEC,
  DEFAULT_CONSISTENCY_SHOTS,
  DEFAULT_DEPTH_MATTING_BACKENDS,
  sanitizeGenParam,
  planDriftRegeneration,
  validateChromaKeyParams,
  validateDepthMattingBackend,
  selectDepthMattingFallback,
} from '../lib/gen-consistency-matting.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

test('v3.0.94 clean-room notice & sanitizeGenParam', async () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator/lib/gen-consistency-matting.js'),
    'utf8',
  )
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.equal(sanitizeGenParam('<script>javascript:alert(1)</script>;{url(x)}'), 'scriptalert(1)/scriptx)')
  assert.equal(sanitizeGenParam('a'.repeat(200), 16).length, 16)
})

test('v3.0.94 consistency refs hash, seed lock, continuity checklist, drift not_evaluated & selective regen', async () => {
  assert.deepEqual([...CONTINUITY_KEYS], ['wardrobe', 'lighting', 'camera', 'background'])
  const shots = [
    ...DEFAULT_CONSISTENCY_SHOTS,
    {
      shotId: 'S04-bad-ref',
      refs: [{ refId: 'r1', role: 'identity', hash: 'md5:1234' }],
      lockedSeed: 42,
      lockedParams: JSON.parse('{"cfg":7,"__proto__":{"hacked":true}}'),
      continuity: { wardrobe: true, lighting: true, camera: true, background: true },
      driftScore: 0.05,
    },
  ]
  const plan = planDriftRegeneration(shots, 0.25)
  assert.equal(plan.execute, false)
  assert.equal(plan.evaluatedCount, 3)
  assert.equal(plan.notEvaluatedCount, 1)

  const regenIds = plan.regenerateShots.map((s) => s.shotId)
  assert.deepEqual(regenIds, ['S02', 'S04-bad-ref'])
  assert.equal(plan.regenerateShots.every((s) => s.execute === false), true)

  const s03 = plan.shots.find((s) => s.shotId === 'S03')
  assert.equal(s03.driftStatus, 'not_evaluated')
  assert.equal(s03.driftScore, null)
  assert.equal(s03.needsRegen, false)

  const s04 = plan.shots.find((s) => s.shotId === 'S04-bad-ref')
  assert.equal(s04.invalidRefs.length, 1)
  assert.equal(s04.invalidRefs[0].reason, 'invalid_sha256_hash')
  assert.deepEqual(s04.blockedKeys, ['__proto__'])
})

test('v3.0.94 green-screen chroma-key validation enforces hex, ranges, feather, safe area & pixelProcessed: false', async () => {
  const ok = validateChromaKeyParams(DEFAULT_CHROMA_KEY_SPEC)
  assert.equal(ok.valid, true)
  assert.equal(ok.pixelProcessed, false)
  assert.equal(ok.violations.length, 0)

  const bad = validateChromaKeyParams({
    keyColor: 'green',
    similarity: 1.5,
    smoothness: -0.1,
    spillSuppression: NaN,
    featherPx: 120,
    bgSafeAreaPx: -5,
    foregroundSpillCheck: { enabled: true, maxSpillRatio: 2 },
  })
  assert.equal(bad.valid, false)
  assert.equal(bad.pixelProcessed, false)
  const fields = bad.violations.map((v) => v.field)
  assert.ok(fields.includes('keyColor'))
  assert.ok(fields.includes('similarity'))
  assert.ok(fields.includes('smoothness'))
  assert.ok(fields.includes('spillSuppression'))
  assert.ok(fields.includes('featherPx'))
  assert.ok(fields.includes('bgSafeAreaPx'))
  assert.ok(fields.includes('foregroundSpillCheck.maxSpillRatio'))
})

test('v3.0.94 depth/matting backend rejects unknown license & bundled weights, explicit fallback reason & not_evaluated', async () => {
  assert.deepEqual([...DEPTH_MATTING_TASKS], ['depth', 'matting', 'segmentation'])

  const valid = validateDepthMattingBackend(DEFAULT_DEPTH_MATTING_BACKENDS[0])
  assert.equal(valid.valid, true)
  assert.equal(valid.entry.weightsBundled, false)
  assert.equal(valid.entry.vramMb, 'not_evaluated')
  assert.equal(valid.entry.estimatedMsPerFrame, 'not_evaluated')

  const badLic = validateDepthMattingBackend({ ...DEFAULT_DEPTH_MATTING_BACKENDS[0], license: 'unknown' })
  assert.equal(badLic.valid, false)
  assert.ok(badLic.violations.some((v) => v.reason === 'unknown_or_missing_license'))

  const badWeights = validateDepthMattingBackend({ ...DEFAULT_DEPTH_MATTING_BACKENDS[0], weightsBundled: true })
  assert.equal(badWeights.valid, false)
  assert.ok(badWeights.violations.some((v) => v.reason === 'weights_must_not_be_bundled'))

  const badTask = validateDepthMattingBackend({ ...DEFAULT_DEPTH_MATTING_BACKENDS[0], task: 'upscale' })
  assert.equal(badTask.valid, false)
  assert.ok(badTask.violations.some((v) => v.reason === 'task_not_allowlisted'))

  const primary = selectDepthMattingFallback(DEFAULT_DEPTH_MATTING_BACKENDS, {
    'depth-primary-plan': true,
    'matting-backup-plan': true,
  })
  assert.equal(primary.status, 'primary')
  assert.equal(primary.downgraded, false)
  assert.equal(primary.reason, null)
  assert.equal(primary.vramMb, 'not_evaluated')

  const fallback = selectDepthMattingFallback(DEFAULT_DEPTH_MATTING_BACKENDS, {
    'depth-primary-plan': false,
    'matting-backup-plan': true,
  })
  assert.equal(fallback.status, 'downgraded')
  assert.equal(fallback.downgraded, true)
  assert.equal(fallback.selected.name, 'matting-backup-plan')
  assert.match(fallback.reason, /fallback_to_matting-backup-plan/)

  const none = selectDepthMattingFallback(DEFAULT_DEPTH_MATTING_BACKENDS, {})
  assert.equal(none.status, 'unavailable')
  assert.equal(none.selected, null)
  assert.equal(none.downgraded, true)
  assert.match(none.reason, /no_available_backend/)
})

test('v3.0.94 dashboard panel, solid CSS slice (no gradients), mirrors, script placement & mock-DOM smoke', async () => {
  const dashPath = path.join(ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html')
  const mirrorPath = path.join(ROOT, 'ui/production-dashboard.html')
  const html = fs.readFileSync(dashPath, 'utf8')
  const mirror = fs.readFileSync(mirrorPath, 'utf8')

  assert.equal(html, mirror, 'dual production-dashboard.html mirrors must be byte-identical')
  const panelTpl = await assertPanelTemplate('genConsistencyMattingPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  const cssStart = panelsCss.indexOf('/* v3.0.94 gen-consistency-matting */')
  const cssEnd = panelsCss.indexOf('/* v3.0.93 collab-recovery-sync */')
  assert.ok(cssStart !== -1 && cssEnd !== -1 && cssStart < cssEnd, 'v3.0.94 CSS must precede v3.0.93 marker')
  const cssSlice = panelsCss.slice(cssStart, cssEnd)
  assert.doesNotMatch(cssSlice, /linear-gradient|radial-gradient|conic-gradient/i, 'v3.0.94 CSS must not use gradients')

  assert.doesNotMatch(html, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com)/i, 'no external CDN')

  const lastBodyClose = html.lastIndexOf('</body>')
  // GPT r32: slice by Core module boundary, not next version marker (none after v93; old slice ran to EOF)
  const moduleMarker = '/* --- Core module #14 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #14 marker')
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const scriptBody = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.ok(scriptBody.includes("document.getElementById('genConsistencyMattingPanel')"), 'module #14 must resolve genConsistencyMattingPanel')
  assert.ok(!scriptBody.includes('</body>'), 'injected script must not contain </body>')
  assert.doesNotMatch(scriptBody, /\.innerHTML\b/, 'v3.0.94 script must use pure DOM textContent')
  assert.match(scriptBody, /\.textContent\s*=/, 'v3.0.94 script must assign text through textContent')

  // Mock-DOM smoke test
  const elements = new Map()
  const makeEl = (id, tag = 'div') => {
    const el = {
      id,
      tagName: tag.toUpperCase(),
      value: id === 'gcmMaxDrift' ? '0.25' : id === 'gcmKeyColor' ? '#00b140' : id === 'gcmFeatherPx' ? '4' : '',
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
    'genConsistencyMattingPanel',
    'gcmMaxDrift',
    'gcmMaxDriftLabel',
    'gcmConsistencyList',
    'gcmConsistencyBadge',
    'gcmConsistencyNote',
    'gcmKeyColor',
    'gcmFeatherPx',
    'gcmChromaCheckBtn',
    'gcmChromaList',
    'gcmChromaBadge',
    'gcmChromaNote',
    'gcmPrimaryAvail',
    'gcmBackupAvail',
    'gcmBackendList',
    'gcmBackendBadge',
    'gcmBackendNote',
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

  assert.equal(elements.get('gcmConsistencyList').children.length, 3)
  assert.match(elements.get('gcmConsistencyBadge').textContent, /重生成 1/)
  assert.match(elements.get('gcmChromaBadge').textContent, /pixelProcessed: false/)
  assert.match(elements.get('gcmBackendBadge').textContent, /主后端就绪/)

  // Trigger interactive downgrade
  elements.get('gcmPrimaryAvail').checked = false
  elements.get('gcmPrimaryAvail').listeners.change()
  assert.match(elements.get('gcmBackendBadge').textContent, /已降级/)
  assert.match(elements.get('gcmBackendNote').textContent, /downgraded: true/)

  // Trigger invalid hex check
  elements.get('gcmKeyColor').value = 'bad-color'
  elements.get('gcmChromaCheckBtn').listeners.click()
  assert.match(elements.get('gcmChromaBadge').textContent, /keyColor/)
})
