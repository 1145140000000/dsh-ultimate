import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  AVATAR_PIPELINE_PRIORS,
  AVATAR_PIPELINE_STAGES,
  sanitizeAvatarPipelineParam,
  lookupAvatarPipelineStage,
  filterAvatarPipelineStages,
  validateAvatarSingleImagePipeline,
  recommendAvatarDowngradeLadder,
  buildAvatarPipelineSnapshot,
} from '../lib/avatar-single-image-pipeline.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')

function createMockElement(tag, id = '') {
  const el = {
    tagName: String(tag).toUpperCase(),
    id,
    className: '',
    textContent: '',
    value: '',
    children: [],
    listeners: {},
    get firstChild() {
      return this.children[0] || null
    },
    appendChild(child) {
      this.children.push(child)
      return child
    },
    removeChild(child) {
      const idx = this.children.indexOf(child)
      if (idx >= 0) this.children.splice(idx, 1)
      return child
    },
    replaceChildren(...nodes) {
      this.children = [...nodes]
    },
    addEventListener(type, fn) {
      this.listeners[type] = this.listeners[type] || []
      this.listeners[type].push(fn)
    },
  }
  return el
}

function createMockDocument() {
  const ids = [
    'avatarPipelinePanel',
    'aspAdvisoryBadge',
    'aspStatusBadge',
    'aspStageFilter',
    'aspDriveFilter',
    'aspAlertsBox',
    'aspDowngradeBox',
    'aspStageGrid',
  ]
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  return {
    getElementById(id) {
      return map.get(id) || null
    },
    createElement(tag) {
      return createMockElement(tag)
    },
    _map: map,
  }
}

function run() {
  let passed = 0
  const t = (name, fn) => {
    fn()
    passed += 1
    console.log(`[PASS] ${name}`)
  }

  t('stage registry completeness and prior tier', () => {
    assert.ok(AVATAR_PIPELINE_STAGES.length >= 8 && AVATAR_PIPELINE_STAGES.length <= 10)
    assert.equal(AVATAR_PIPELINE_PRIORS.sourceTier, 'prior')
    for (const s of AVATAR_PIPELINE_STAGES) {
      assert.ok(s.id && s.name && s.stage)
      assert.ok(s.inputRequirements && s.confidenceBand && Array.isArray(s.risks))
      assert.ok(Array.isArray(s.conflicts) && Array.isArray(s.compatibleWith))
      assert.equal(s.sourceTier, 'prior')
    }
  })

  t('lookup and filter stages by stage / driveMode', () => {
    assert.equal(lookupAvatarPipelineStage('input_qc')?.stage, 'intake')
    assert.equal(lookupAvatarPipelineStage('compliance_disclosure')?.name, '合规标记')
    assert.equal(lookupAvatarPipelineStage('nonexistent_stage'), null)
    const qaStages = filterAvatarPipelineStages({ stage: 'qa' })
    assert.equal(qaStages.length, 1)
    assert.equal(qaStages[0].id, 'temporal_consistency')
    const lipSyncStages = filterAvatarPipelineStages({ driveMode: 'lipSync' })
    assert.ok(lipSyncStages.some((s) => s.id === 'viseme_sync'))
    assert.ok(!lipSyncStages.some((s) => s.id === 'hand_occlusion_guard'))
  })

  t('missing data honestly reports not_evaluated', () => {
    const res = validateAvatarSingleImagePipeline({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('validation warnings: face area, keypoint, lipsync offset, consent, flicker', () => {
    const res = validateAvatarSingleImagePipeline({
      faceAreaRatio: 0.05,
      keypointConfidence: 0.4,
      lipSyncOffsetMs: 90,
      portraitConsent: false,
      aiGeneratedLabel: false,
      flicker: 0.2,
    })
    assert.equal(res.status, 'warn')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('FACE_AREA_TOO_SMALL'))
    assert.ok(codes.includes('KEYPOINT_CONFIDENCE_LOW'))
    assert.ok(codes.includes('LIPSYNC_OFFSET_EXCEEDED'))
    assert.ok(codes.includes('MISSING_PORTRAIT_CONSENT'))
    assert.ok(codes.includes('MISSING_AI_GENERATED_LABEL'))
    assert.ok(codes.includes('TEMPORAL_FLICKER_HIGH'))
  })

  t('declaredIntent exemption leaves trace', () => {
    const res = validateAvatarSingleImagePipeline({
      faceAreaRatio: 0.05,
      declaredIntent: ['FACE_AREA_TOO_SMALL'],
    })
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].code, 'FACE_AREA_TOO_SMALL')
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('parameter sanitization clamps and cleans strings', () => {
    const p = sanitizeAvatarPipelineParam({
      driveMode: 'invalid',
      faceAreaRatio: 2.5,
      flicker: -1,
      declaredIntent: ['  <b>FACE_AREA_TOO_SMALL</b>  '],
    })
    assert.equal(p.driveMode, 'lipSync')
    assert.equal(p.faceAreaRatio, 1)
    assert.equal(p.flicker, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))
  })

  t('downgrade ladder recommends appropriate tier', () => {
    const good = recommendAvatarDowngradeLadder({
      faceAreaRatio: 0.35,
      keypointConfidence: 0.9,
      lipSyncOffsetMs: 10,
      flicker: 0.02,
      aiGeneratedLabel: true,
      portraitConsent: true,
    })
    assert.equal(good.recommendedLevel, 0)
    assert.equal(good.ladder.length, 3)
    assert.equal(good.ladder[0].label, '全驱动')
    assert.equal(good.ladder[1].label, '仅口型+微动作')
    assert.equal(good.ladder[2].label, '静态图+推镜+字幕')

    const mid = recommendAvatarDowngradeLadder({ keypointConfidence: 0.5 })
    assert.equal(mid.recommendedLevel, 1)

    const severe = recommendAvatarDowngradeLadder({ faceAreaRatio: 0.04, portraitConsent: false })
    assert.equal(severe.recommendedLevel, 2)
  })

  t('snapshot aggregates stages, validation and downgrade', () => {
    const snap = buildAvatarPipelineSnapshot({ driveMode: 'refVideo', flicker: 0.15 })
    assert.equal(snap.version, 'v3.0.133')
    assert.equal(snap.totalStages, AVATAR_PIPELINE_STAGES.length)
    assert.equal(snap.validation.status, 'warn')
    assert.equal(snap.downgrade.recommendedLevel, 1)
    assert.equal(snap.advisoryOnly, true)
    assert.equal(snap.hardBlock, false)
  })

  t('dashboard HTML mirrors, CSS slice, zero gradient, script placement, no CDN', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.133 avatar-single-image-pipeline */',
      '/* v3.0.132 origami-fold-transition */',
      { root: path.resolve(__dirname, '..'), label: 'v453-avatar-single-image-pipeline.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v133 CSS must not use gradients')

    const p133 = panelTemplateOrder('avatarPipelinePanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p132 = panelTemplateOrder('origamiFoldPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p133 < p132, '#avatarPipelinePanel must precede #origamiFoldPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'avatarPipelinePanel'))
    assert.ok(scriptBody.includes("document.getElementById('avatarPipelinePanel')"), 'missing avatarPipelinePanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderAvatarPipelinePanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'avatarPipelinePanel'))
    assert.ok(code.includes("document.getElementById('avatarPipelinePanel')"), 'missing avatarPipelinePanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'avatarPipelinePanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderAvatarPipelinePanel, 'function')

    const res = sandbox.window.renderAvatarPipelinePanel(
      buildAvatarPipelineSnapshot({ driveMode: 'lipSync', faceAreaRatio: 0.05, portraitConsent: false })
    )
    assert.ok(res.renderedCount >= 1)
    assert.equal(res.status, 'warn')
    assert.equal(mockDoc.getElementById('aspStatusBadge').textContent, 'warn')
    assert.ok(mockDoc.getElementById('aspAlertsBox').children.length >= 2)
  })

  console.log(`v453-avatar-single-image-pipeline: ${passed}/${passed} passed`)
}

run()
