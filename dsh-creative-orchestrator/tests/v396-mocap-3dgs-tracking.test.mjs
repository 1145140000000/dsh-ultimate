import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  GS3D_FORMAT_ALLOWLIST,
  DEFAULT_MOCAP_PLAN,
  DEFAULT_3DGS_PLAN,
  DEFAULT_CAMERA_TRACKING_PLAN,
  sanitizeMocapParam,
  validateMocapPlan,
  validateMocapBackend,
  validate3dgsScenePlan,
  validate3dgsBackend,
  validateCameraTrackingPlan,
} from '../lib/mocap-3dgs-tracking.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

test('v3.0.96 clean-room notice & sanitizeMocapParam', async () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator/lib/mocap-3dgs-tracking.js'),
    'utf8',
  )
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.equal(sanitizeMocapParam('<script>javascript:alert(1)</script>;{url(x)}'), 'scriptalert(1)/scriptx)')
  assert.equal(sanitizeMocapParam('c'.repeat(200), 10).length, 10)
})

test('v3.0.96 monocular mocap plan, missing joints, jitter not_evaluated & backend gates', async () => {
  const ok = validateMocapPlan(DEFAULT_MOCAP_PLAN)
  assert.equal(ok.valid, true)
  assert.equal(ok.missingJoints.length, 0)
  assert.equal(ok.jitterStatus, 'not_evaluated')
  assert.equal(ok.jitterScore, null)

  const missing = validateMocapPlan({
    ...DEFAULT_MOCAP_PLAN,
    smoothingWindow: 0,
    minConfidence: 1.5,
    retargetMap: { hips: 'Hips' },
    jitterScore: 0.14,
  })
  assert.equal(missing.valid, false)
  assert.ok(missing.missingJoints.includes('leftHip'))
  assert.ok(missing.missingJoints.includes('rightHip'))
  assert.equal(missing.jitterStatus, 'evaluated')
  assert.equal(missing.jitterScore, 0.14)

  assert.equal(
    validateMocapBackend({ name: 'mocap-a', license: 'Apache-2.0', weightsBundled: false }).valid,
    true,
  )
  assert.equal(
    validateMocapBackend({ name: 'mocap-b', license: 'unknown', weightsBundled: false }).valid,
    false,
  )
  assert.equal(
    validateMocapBackend({ name: 'mocap-c', license: 'MIT', weightsBundled: true }).valid,
    false,
  )
})

test('v3.0.96 3DGS scene defaults .spz, budgets, allowlist, coverage & avoidsRestrictedOriginalCode', async () => {
  assert.deepEqual([...GS3D_FORMAT_ALLOWLIST], ['.spz', '.ply', '.splat'])

  const ok = validate3dgsScenePlan(DEFAULT_3DGS_PLAN)
  assert.equal(ok.valid, true)
  assert.equal(ok.normalized.format, '.spz')
  assert.equal(ok.coverageOk, true)

  const badFmt = validate3dgsScenePlan({
    ...DEFAULT_3DGS_PLAN,
    format: '.obj',
    orbitDeg: 90,
    elevationLayers: 1,
  })
  assert.equal(badFmt.valid, false)
  assert.equal(badFmt.coverageOk, false)
  assert.ok(badFmt.violations.some((v) => v.reason === 'format_not_allowlisted'))
  assert.ok(badFmt.violations.some((v) => v.reason === 'insufficient_camera_pose_coverage'))

  const okBackend = validate3dgsBackend({
    name: 'gs3d-clean',
    license: 'BSD-3-Clause',
    weightsBundled: false,
    avoidsRestrictedOriginalCode: true,
  })
  assert.equal(okBackend.valid, true)

  const badRestricted = validate3dgsBackend({
    name: 'gs3d-bad',
    license: 'MIT',
    weightsBundled: false,
    avoidsRestrictedOriginalCode: false,
  })
  assert.equal(badRestricted.valid, false)
  assert.ok(badRestricted.violations.some((v) => v.reason === 'must_declare_avoids_restricted_original_code'))

  const badLic = validate3dgsBackend({
    name: 'gs3d-unlic',
    license: 'unknown',
    weightsBundled: false,
    avoidsRestrictedOriginalCode: true,
  })
  assert.equal(badLic.valid, false)
})

test('v3.0.96 camera tracking features, reproj error, drift relocalization, failure reason & not_evaluated', async () => {
  const ok = validateCameraTrackingPlan(DEFAULT_CAMERA_TRACKING_PLAN)
  assert.equal(ok.valid, true)
  assert.equal(ok.trackingStatus, 'ok')
  assert.equal(ok.relocalizeTriggered, false)

  const reloc = validateCameraTrackingPlan({
    ...DEFAULT_CAMERA_TRACKING_PLAN,
    measuredDriftPx: 5.2,
  })
  assert.equal(reloc.trackingStatus, 'relocalizing')
  assert.equal(reloc.relocalizeTriggered, true)
  assert.match(reloc.reason, /drift_relocalize_triggered/)

  const failed = validateCameraTrackingPlan({
    ...DEFAULT_CAMERA_TRACKING_PLAN,
    solveFailed: true,
    failureReason: 'insufficient_parallax',
  })
  assert.equal(failed.valid, false)
  assert.equal(failed.trackingStatus, 'failed')
  assert.equal(failed.relocalizeTriggered, true)
  assert.equal(failed.reason, 'insufficient_parallax')

  const notEval = validateCameraTrackingPlan({
    minFeatures: 250,
    maxReprojErrorPx: 1.5,
    keyframeInterval: 10,
  })
  assert.equal(notEval.valid, true)
  assert.equal(notEval.trackingStatus, 'not_evaluated')
  assert.equal(notEval.reason, 'missing_tracking_measurements')
})

test('v3.0.96 dashboard panel, solid CSS slice (no gradients, before v95), mirrors, script placement & mock-DOM smoke', async () => {
  const dashPath = path.join(ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html')
  const mirrorPath = path.join(ROOT, 'ui/production-dashboard.html')
  const html = fs.readFileSync(dashPath, 'utf8')
  const mirror = fs.readFileSync(mirrorPath, 'utf8')

  assert.equal(html, mirror, 'dual production-dashboard.html mirrors must be byte-identical')
  const panelTpl = await assertPanelTemplate('mocap3dgsTrackingPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  const cssStart = panelsCss.indexOf('/* v3.0.96 mocap-3dgs-tracking */')
  const cssEnd = panelsCss.indexOf('/* v3.0.95 dub-lipsync-shots */')
  assert.ok(cssStart !== -1 && cssEnd !== -1 && cssStart < cssEnd, 'v3.0.96 CSS must strictly precede v3.0.95 marker')
  const cssSlice = panelsCss.slice(cssStart, cssEnd)
  assert.doesNotMatch(cssSlice, /linear-gradient|radial-gradient|conic-gradient/i, 'v3.0.96 CSS must not use gradients')

  assert.doesNotMatch(html, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com)/i, 'no external CDN')

  const lastBodyClose = html.lastIndexOf('</body>')
  // GPT r32: slice by Core module boundary, not next version marker (none after v93; old slice ran to EOF)
  const moduleMarker = '/* --- Core module #16 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #16 marker')
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const scriptBody = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.ok(scriptBody.includes("document.getElementById('mocap3dgsTrackingPanel')"), 'module #16 must resolve mocap3dgsTrackingPanel')
  assert.ok(!scriptBody.includes('</body>'), 'injected script must not contain </body>')
  assert.doesNotMatch(scriptBody, /\.innerHTML\b/, 'v3.0.96 script must use pure DOM textContent')
  assert.match(scriptBody, /\.textContent\s*=/, 'v3.0.96 script must assign text through textContent')

  // Mock-DOM smoke test
  const elements = new Map()
  const makeEl = (id, tag = 'div') => {
    const el = {
      id,
      tagName: tag.toUpperCase(),
      value: id === 'mgtSmoothing' ? '5' : id === 'mgtFormat' ? '.spz' : id === 'mgtDriftPx' ? '1.8' : '',
      checked: id !== 'mgtSolveFailed',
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
    'mocap3dgsTrackingPanel',
    'mgtSmoothing',
    'mgtCompleteJoints',
    'mgtMocapList',
    'mgtMocapBadge',
    'mgtMocapNote',
    'mgtFormat',
    'mgtAvoidsRestricted',
    'mgtGsList',
    'mgtGsBadge',
    'mgtGsNote',
    'mgtDriftPx',
    'mgtSolveFailed',
    'mgtTrackList',
    'mgtTrackBadge',
    'mgtTrackNote',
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

  assert.equal(elements.get('mgtMocapList').children.length, 4)
  assert.match(elements.get('mgtMocapBadge').textContent, /not_evaluated/)
  assert.match(elements.get('mgtGsBadge').textContent, /\.spz/)
  assert.match(elements.get('mgtTrackBadge').textContent, /跟踪正常/)

  // Toggle missing joints
  elements.get('mgtCompleteJoints').checked = false
  elements.get('mgtCompleteJoints').listeners.change()
  assert.match(elements.get('mgtMocapBadge').textContent, /缺关节/)

  // Toggle solve failed
  elements.get('mgtSolveFailed').checked = true
  elements.get('mgtSolveFailed').listeners.change()
  assert.match(elements.get('mgtTrackBadge').textContent, /解算失败/)
  assert.match(elements.get('mgtTrackNote').textContent, /camera_solve_failed/)
})
