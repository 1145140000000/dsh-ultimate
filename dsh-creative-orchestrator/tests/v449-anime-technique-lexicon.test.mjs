import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeAnimeTechniqueParam,
  ANIME_TECHNIQUE_LEXICON,
  lookupAnimeTechnique,
  filterAnimeTechniquesByCategory,
  validateAnimeTechniqueCombo,
  composeAnimeTechniquePrompts,
  buildAnimeTechniqueSnapshot,
} from '../lib/anime-technique-lexicon.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DASH_A = path.join(ROOT, 'ui', 'production-dashboard.html')
const DASH_B = path.resolve(ROOT, '..', 'ui', 'production-dashboard.html')

function makeMockDoc(html) {
  const nodes = new Map()
  const makeNode = (id, tag = 'div') => ({
    id,
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) {
      this.children.push(child)
      this.firstChild = this.children[0] || null
      return child
    },
    removeChild(child) {
      this.children = this.children.filter((c) => c !== child)
      this.firstChild = this.children[0] || null
      return child
    },
    replaceChildren(...next) {
      this.children = [...next]
      this.firstChild = this.children[0] || null
    },
  })
  for (const m of html.matchAll(/id="([^"]+)"/g)) {
    nodes.set(m[1], makeNode(m[1]))
  }
  return {
    getElementById(id) {
      return nodes.get(id) || null
    },
    createElement(tag) {
      return makeNode('', tag)
    },
  }
}

test('v449 lexicon has 14 generic anime techniques, prior tags & sanitizeAnimeTechniqueParam', () => {
  assert.ok(ANIME_TECHNIQUE_LEXICON.length >= 14)
  const required = [
    'cel_shading',
    'smear_frames',
    'impact_frames',
    'limited_animation',
    'speed_lines',
    'focus_lines',
    'screentone',
    'bold_outline',
    'squash_and_stretch',
    'anticipation',
    'hold_frame',
    'rim_light',
    'background_painting',
    'chibi_deformation',
  ]
  for (const id of required) {
    const entry = lookupAnimeTechnique(id)
    assert.ok(entry, `Missing required technique: ${id}`)
    assert.equal(entry.sourceTier, 'prior')
  }

  assert.equal(lookupAnimeTechnique('赛璐璐平涂').id, 'cel_shading')
  assert.equal(lookupAnimeTechnique('Impact Frames').id, 'impact_frames')
  assert.ok(filterAnimeTechniquesByCategory('动态').length >= 4)

  const cleaned = sanitizeAnimeTechniqueParam('  cel<script>javascript:x;url(y){}</script>\r\n\0 ', 24)
  assert.ok(!cleaned.includes('<'))
  assert.ok(!/javascript:/i.test(cleaned))
  assert.ok(!/url\(/i.test(cleaned))
  assert.ok(!cleaned.includes(';'))
  assert.ok(cleaned.length <= 24)
})

test('v449 validateAnimeTechniqueCombo checks conflicts, overload, impact frame duration & exemption', () => {
  assert.equal(validateAnimeTechniqueCombo([]).status, 'not_evaluated')

  const ok = validateAnimeTechniqueCombo([
    { id: 'cel_shading', strength: 0.7 },
    { id: 'impact_frames', strength: 0.8, durationFrames: 2 },
  ])
  assert.equal(ok.status, 'ok')
  assert.equal(ok.advisoryOnly, true)
  assert.equal(ok.hardBlock, false)

  const bad = validateAnimeTechniqueCombo(
    [
      { id: 'smear_frames', strength: 0.9 },
      { id: 'hold_frame', strength: 0.9 },
      { id: 'impact_frames', strength: 0.9, durationFrames: 8 },
      { id: 'chibi_deformation', strength: 0.6 },
    ],
    { externalTags: ['realistic_proportions'] }
  )
  assert.equal(bad.status, 'warning')
  assert.ok(bad.warnings.some((w) => w.type === 'technique_conflict'))
  assert.ok(bad.warnings.some((w) => w.type === 'technique_context_conflict'))
  assert.ok(bad.warnings.some((w) => w.type === 'strength_sum_overload'))
  assert.ok(bad.warnings.some((w) => w.type === 'impact_frames_duration_exceeded'))

  const exempt = validateAnimeTechniqueCombo(
    [{ id: 'impact_frames', strength: 0.9, durationFrames: 8 }],
    { declaredIntent: 'dramatic_flash_cut' }
  )
  assert.equal(exempt.status, 'ok')
  assert.equal(exempt.exempted, true)
})

test('v449 composeAnimeTechniquePrompts & buildAnimeTechniqueSnapshot', () => {
  assert.equal(composeAnimeTechniquePrompts([]).status, 'not_evaluated')

  const prompts = composeAnimeTechniquePrompts(['cel_shading', 'rim_light'])
  assert.equal(prompts.status, 'ok')
  assert.equal(prompts.positiveFragments.length, 2)
  assert.equal(prompts.negativeFragments.length, 2)
  assert.ok(prompts.positivePrompt.includes('cel shading'))

  const snap = buildAnimeTechniqueSnapshot({
    selection: [{ id: 'cel_shading', strength: 0.7 }, { id: 'bold_outline', strength: 0.6 }],
  })
  assert.equal(snap.version, '3.0.129')
  assert.equal(snap.sourceTier, 'prior')
  assert.equal(snap.lexiconCount, 14)
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
})

test('v449 dashboard CSS slice, panel order, mirror parity, script isolation & mock DOM smoke', () => {
  const htmlA = fs.readFileSync(DASH_A, 'utf8')
  const htmlB = fs.readFileSync(DASH_B, 'utf8')
  assert.equal(htmlA, htmlB, 'Dual HTML mirrors must be byte-identical')

  const cssStart = htmlA.indexOf('/* v3.0.129 anime-technique-lexicon */')
  const cssEnd = htmlA.indexOf('/* v3.0.128 skeletal-motion-prompt */')
  assert.ok(cssStart !== -1 && cssEnd !== -1 && cssStart < cssEnd, 'CSS marker must precede v3.0.128')
  const cssSlice = htmlA.slice(cssStart, cssEnd)
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'No gradients allowed in v3.0.129 CSS')

  const p129 = htmlA.indexOf('id="animeTechniquePanel"')
  const p128 = htmlA.indexOf('id="skeletalMotionPanel"')
  assert.ok(p129 !== -1 && p128 !== -1 && p129 < p128, 'animeTechniquePanel must precede skeletalMotionPanel')

  const scriptAnchor = htmlA.indexOf("document.getElementById('animeTechniquePanel')")
  assert.ok(scriptAnchor !== -1, 'Missing script anchor for animeTechniquePanel')
  const scriptStart = htmlA.lastIndexOf('<script>', scriptAnchor)
  const scriptEnd = htmlA.indexOf('</script>', scriptAnchor)
  assert.ok(scriptStart !== -1 && scriptEnd > scriptStart)
  const scriptCode = htmlA.slice(scriptStart + '<script>'.length, scriptEnd)
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')
  assert.ok(scriptEnd < htmlA.lastIndexOf('</body>'), 'Script must appear before last </body>')

  const panelSlice = htmlA.slice(p129, p128)
  assert.ok(!/https?:\/\//i.test(panelSlice + scriptCode), 'Zero external CDN URLs in panel or script')

  const document = makeMockDoc(htmlA)
  const windowObj = {}
  vm.runInNewContext(scriptCode, { document, window: windowObj })
  assert.equal(typeof windowObj.renderAnimeTechniquePanel, 'function')

  const snap = buildAnimeTechniqueSnapshot({
    selection: [{ id: 'cel_shading', strength: 0.7 }, { id: 'impact_frames', strength: 0.8, durationFrames: 2 }],
  })
  windowObj.renderAnimeTechniquePanel(snap)
  assert.equal(document.getElementById('atlOverviewGrid').children.length, 4)
  assert.equal(document.getElementById('atlStatusList').children.length, 3)
})
