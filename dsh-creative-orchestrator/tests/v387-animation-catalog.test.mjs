import { loadPanelTemplate } from './helpers/panel-shard-templates.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  ANIMATION_CATEGORIES,
  ANIMATION_CATALOG,
  TOOL_ECOSYSTEM_FLOW,
  sanitizeCatalogParam,
  validateAnimationEntry,
  validateAnimationCatalog,
  filterAndSortAnimations,
  groupAnimationsByCategory,
  validateToolEcosystemFlow,
} from '../lib/animation-catalog.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORCH_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(ORCH_ROOT, '..')

test('v3.0.87 header notice, offline safety & param sanitization', async () => {
  const src = fs.readFileSync(path.join(ORCH_ROOT, 'lib/animation-catalog.js'), 'utf8')
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.doesNotMatch(src, /\bfetch\s*\(/)
  assert.doesNotMatch(src, /child_process/)
  assert.doesNotMatch(src, /https?:\/\//)
  assert.equal(sanitizeCatalogParam('a<b>;javascript:c\0'), 'abc')
})

test('v3.0.87 ANIMATION_CATALOG >= 24 entries and validation positive/negative cases', async () => {
  assert.ok(ANIMATION_CATALOG.length >= 24, `expected >= 24 entries, got ${ANIMATION_CATALOG.length}`)
  const res = validateAnimationCatalog(ANIMATION_CATALOG)
  assert.equal(res.ok, true, res.violations.join('; '))
  assert.equal(res.count, ANIMATION_CATALOG.length)

  // Negative cases
  const dup = validateAnimationCatalog([ANIMATION_CATALOG[0], ANIMATION_CATALOG[0]])
  assert.equal(dup.ok, false)
  assert.ok(dup.violations.some((v) => /duplicate/i.test(v)))

  assert.equal(validateAnimationEntry({ ...ANIMATION_CATALOG[0], id: 'NotKebab_Case' }).ok, false)
  assert.equal(validateAnimationEntry({ ...ANIMATION_CATALOG[0], nameZh: '' }).ok, false)
  assert.equal(validateAnimationEntry({ ...ANIMATION_CATALOG[0], category: '未知' }).ok, false)
  assert.equal(validateAnimationEntry({ ...ANIMATION_CATALOG[0], durationRangeSec: [1.5, 0.5] }).ok, false)
  assert.equal(validateAnimationEntry({ ...ANIMATION_CATALOG[0], durationRangeSec: [0, 1] }).ok, false)
  assert.equal(validateAnimationEntry({ ...ANIMATION_CATALOG[0], useWhen: [], avoidWhen: [] }).ok, false)
  assert.equal(validateAnimationEntry({ ...ANIMATION_CATALOG[0], reducedMotion: '' }).ok, false)
})

test('v3.0.87 filter, bilingual search, sort & group counts', async () => {
  const transitions = filterAndSortAnimations(ANIMATION_CATALOG, { category: '转场' })
  assert.ok(transitions.length >= 4)
  assert.ok(transitions.every((i) => i.category === '转场'))

  const zhHit = filterAndSortAnimations(ANIMATION_CATALOG, { query: '希区柯克' })
  assert.equal(zhHit.length, 1)
  assert.equal(zhHit[0].id, 'hitchcock-zoom')

  const enHit = filterAndSortAnimations(ANIMATION_CATALOG, { query: 'match-cut' })
  assert.equal(enHit.length, 1)

  const shortOnes = filterAndSortAnimations(ANIMATION_CATALOG, { maxDurationSec: 0.2, sortBy: 'duration', sortDir: 'asc' })
  assert.ok(shortOnes.length >= 1)
  for (let i = 1; i < shortOnes.length; i++) {
    assert.ok(shortOnes[i].durationRangeSec[0] >= shortOnes[i - 1].durationRangeSec[0])
  }

  const groups = groupAnimationsByCategory(ANIMATION_CATALOG)
  let total = 0
  for (const cat of ANIMATION_CATEGORIES) {
    assert.equal(groups[cat].count, groups[cat].items.length)
    total += groups[cat].count
  }
  assert.equal(total, ANIMATION_CATALOG.length)
})

test('v3.0.87 tool ecosystem flow validator positive & negative cases', async () => {
  const ok = validateToolEcosystemFlow(TOOL_ECOSYSTEM_FLOW)
  assert.equal(ok.ok, true, ok.violations.join('; '))
  assert.ok(ok.nodeCount >= 6)
  assert.ok(ok.edgeCount >= 6)

  const bad = validateToolEcosystemFlow({
    nodes: [
      { id: 'n1', label: 'A', group: '非法', state: 'enabled' },
      { id: 'n2', label: 'B', group: '系统', state: 'bogus' },
    ],
    edges: [
      { from: 'n1', to: 'missing', kind: 'x' },
      { from: 'n2', to: 'n2', kind: 'self' },
    ],
  })
  assert.equal(bad.ok, false)
  assert.ok(bad.violations.some((v) => /invalid group/i.test(v)))
  assert.ok(bad.violations.some((v) => /invalid state/i.test(v)))
  assert.ok(bad.violations.some((v) => /dangling/i.test(v)))
  assert.ok(bad.violations.some((v) => /self-loop/i.test(v)))
})

test('v3.0.87 dashboard panel, mirror sync, script placement & mock-DOM smoke', async () => {
  const dash = fs.readFileSync(path.join(ORCH_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const mirror = fs.readFileSync(path.join(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(Buffer.compare(Buffer.from(dash), Buffer.from(mirror)), 0)
  const parentTpl = await loadPanelTemplate('modelSearchStudioPanel__4', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  assert.ok(parentTpl.includes('id="animationCatalogPanel"'))
  assert.match(parentTpl, /id="acCatalogGrid"/)
  assert.match(parentTpl, /id="acFlowList"/)
  assert.doesNotMatch(dash, /https?:\/\/(?:cdn|unpkg|jsdelivr|fonts\.googleapis|cdnjs)/i)

  const scriptMarker = '// v3.0.87 Animation Catalog & Tool Ecosystem Flow'
  const idxScript = coreSrc.indexOf(scriptMarker)
  const lastBody = dash.lastIndexOf('</body>')
  assert.ok(idxScript > 0 && idxScript < lastBody)
  assert.ok(lastBody > dash.length - 30)
  assert.ok(coreSrc.indexOf("fitScript + '</body>'") < idxScript)

  const code = coreSrc
  const els = new Map()
  const makeEl = (id = '') => ({
    id,
    value: id === 'acCategorySel' ? 'all' : (id === 'acSortSel' ? 'nameZh' : ''),
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    addEventListener() {},
    appendChild(child) { this.children.push(child); this.firstChild = this.children[0] || null },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); this.firstChild = this.children[0] || null },
  })
  for (const id of ['acGroupCounts', 'acCatalogGrid', 'acFlowList', 'acCategorySel', 'acSearchInput', 'acSortSel']) {
    els.set(id, makeEl(id))
  }
  const win = {}
  vm.runInNewContext(code, {
    window: win,
    document: { getElementById: (id) => els.get(id) || null, createElement: () => makeEl() },
    setTimeout: () => 0,
  })
  assert.equal(typeof win.__dshRenderAnimationCatalog, 'function')
  win.__dshRenderAnimationCatalog()
  assert.equal(els.get('acCatalogGrid').children.length, 24)
  assert.ok(els.get('acGroupCounts').children.length >= 5)
  assert.ok(els.get('acFlowList').children.length >= 9)
})
