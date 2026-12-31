import { extractPanelParameterSchema } from './panel-result-render.js'
import { parseFieldBands, buildPanelFormModel } from './panel-form.js'
/**
 * Panel catalog (Round 74, capability direction; Round 75 B-class wiring).
 * Classifies dashboard panels by execution readiness so wiring work targets
 * panels whose backend already exists instead of duplicating capability.
 * A wired: submit -> render-jobs works today (EffectCraft render).
 * B backend-available: exact-stem lib module exists; Round 75 wires these
 *   through the unified panel-compute execution contract
 *   (lib/panel-compute-registry.js), so B panels are executable via
 *   submitAsync with operation 'compute' (the default for B panels).
 * C partial: a related lib module exists. Round 76 wires these through the
 *   same panel-compute contract (related-module entry resolution in
 *   lib/panel-compute-registry.js), except panels in
 *   COMPUTE_EXCLUDED_PANELS whose related module is not a computation.
 * D frontend-only: no backend module found yet. Round 77 maps the 57
 * acronym D panels via PANEL_MODULE_ALIASES plus new lib/job-health.js
 * (exact stem) and lib/neko-assistant.js (alias), leaving D empty.
 */

/** Panels whose related module must NOT be compute-executed, with reason. */
export const COMPUTE_EXCLUDED_PANELS = Object.freeze({
  // lib/update-route.js only exports createUpdateRoute(updater): it builds
  // an HTTP route around a live updater, it is not a pure computation.
  updatePanel: 'related module lib/update-route.js is a route factory, not a compute entry',
})
/**
 * Round 77: acronym/short-stem panels whose compute module exists under a
 * longer name (adamPanel -> lib/adam-bias-correction.js). Curated mapping,
 * probed 2026-12-31: every target exports a build*Snapshot entry returning
 * an object on {}. Alias panels classify as C with match 'alias' so catalog,
 * adapter and executor keep sharing one classification.
 */
export const PANEL_MODULE_ALIASES = Object.freeze({
  adamPanel: 'adam-bias-correction',
  mamBackup321PlanPanel: 'mam-backup-321-plan',  // Round 107: digit stem alias
  beamPanel: 'beam-search',
  biasVarPanel: 'bias-variance',
  bpePanel: 'bpe-vocab',
  ceKlPanel: 'cross-entropy-kl',
  csPanel: 'compressed-sensing',
  cvPanel: 'cross-validation',
  dashPanel: 'dash-speed-feel',
  diagPhrasePanel: 'four-question-diagnosis',
  dicePanel: 'dice-iou',
  distillPanel: 'distillation-temp',
  fftPanel: 'fft-resolution-window',
  fixPhrasePanel: 'pinpoint-fix-phrases',
  foamPanel: 'water-foam-whitecap',
  gbdtPanel: 'gbdt-shrinkage',
  gdLrPanel: 'gradient-descent-lr',
  gopPanel: 'gop-keyframe-interval',
  gradClipPanel: 'grad-clipping',
  gtaoPanel: 'gtao-ambient-occlusion',
  haasPanel: 'haas-precedence-delay',
  haloPanel: 'ice-crystal-halo',
  hsFlowPanel: 'horn-schunck',
  inpaintPanel: 'inpainting-diffusion',
  lkFlowPanel: 'lucas-kanade-flow',
  loraPanel: 'lora-rank',
  lrSchedulePanel: 'gradient-descent-lr',
  nccPanel: 'template-ncc',
  nekoPanel: 'neko-assistant',
  nlmPanel: 'nonlocal-means',
  nlm2Panel: 'nonlocal-means',
  ompPanel: 'sparse-omp',
  orbPanel: 'orb-hamming',
  pcaPanel: 'pca-variance',
  pidPanel: 'pid-damping-overshoot',
  posEncPanel: 'positional-encoding',
  pplPanel: 'lm-perplexity',
  prfPanel: 'precision-recall-f1',
  rocPanel: 'roc-youden',
  roomModePanel: 'room-axial-modes',
  rt60Panel: 'room-reverb-rt60',
  siftPanel: 'sift-scale-space',
  slicPanel: 'slic-superpixel',
  smaaPanel: 'smaa-antialias',
  snakePanel: 'active-contour',
  splPanel: 'spl-distance-attenuation',
  srgbPanel: 'srgb-eotf',
  stabCropPanel: 'stabilization-crop-margin',
  svmPanel: 'svm-margin',
  taaPanel: 'temporal-anti-aliasing',
  texResPanel: 'texture-resolution-atlas',
  tfidfPanel: 'tf-idf',
  tirPanel: 'total-internal-reflection',
  tofPanel: 'time-of-flight',
  tsnePanel: 'tsne-perplexity',
  tvPanel: 'total-variation',
  tvcPresetPanel: 'tvc-category-presets',
})

export const WIRED_PANELS = Object.freeze({
  effectCraftPanel: { backend: 'effectcraft', category: 'text-animation' },
  aePipelineSyncPanel: { backend: 'effectcraft', category: 'text-animation' },
  bloomGlowPanel: { backend: 'effectcraft', category: 'glow' },
  particleBudgetPanel: { backend: 'effectcraft', category: 'particles' },
  particleLifetimePanel: { backend: 'effectcraft', category: 'particles' },
  rainParticlesPanel: { backend: 'effectcraft', category: 'particles' },
  titleCardTimingPanel: { backend: 'effectcraft', category: 'text-animation' },
  subtitleLayoutPanel: { backend: 'effectcraft', category: 'text-animation' },
  subtitleCoverExportPanel: { backend: 'effectcraft', category: 'text-animation' },
  matchCutAnchorPanel: { backend: 'effectcraft', category: 'transition-mask' },
  actionMatchPhasePanel: { backend: 'effectcraft', category: 'transition-mask' },
  punchPanel: { backend: 'effectcraft', category: 'transition-mask' },
  stateTransitionPanel: { backend: 'effectcraft', category: 'transition-mask' },
})

const kebab = (s) => s.replace(/Panel$/, '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2').toLowerCase()
const words = (s) => kebab(s).split('-').filter(Boolean)

/** Exact-stem module name for a panel: cloudCoverPanel -> 'cloud-cover'. */
export const panelStem = (panelId) => kebab(String(panelId || ''))

export function extractPanelIds(html = '') {
  const ids = new Set()
  for (const m of String(html).matchAll(/id="([A-Za-z0-9]+Panel)"/g)) ids.add(m[1])
  return [...ids].sort()
}

export function classifyPanel(panelId, libFileNames = []) {
  if (WIRED_PANELS[panelId]) return { panelId, class: 'A', execution: 'render', operation: 'render', ...WIRED_PANELS[panelId] }
  const stem = kebab(panelId)
  const libs = libFileNames.map((f) => f.replace(/\.js$/, ''))
  if (libs.includes(stem)) return { panelId, class: 'B', match: 'exact', module: `lib/${stem}.js`, backend: 'panel-compute', operation: 'compute', execution: 'compute' }
  const alias = PANEL_MODULE_ALIASES[panelId]
  if (alias && libs.includes(alias)) return { panelId, class: 'C', match: 'alias', module: `lib/${alias}.js`, backend: 'panel-compute', operation: 'compute', execution: 'compute' }
  const ws = words(panelId)
  const partial = libs.find((l) => ws.length > 1 && ws.every((w) => l.split('-').includes(w)))
    || libs.find((l) => ws.some((w) => w.length >= 5 && l.split('-').includes(w)))
  if (partial) {
    if (COMPUTE_EXCLUDED_PANELS[panelId]) return { panelId, class: 'C', match: 'related', module: `lib/${partial}.js`, execution: null, excludedReason: COMPUTE_EXCLUDED_PANELS[panelId] }
    return { panelId, class: 'C', match: 'related', module: `lib/${partial}.js`, backend: 'panel-compute', operation: 'compute', execution: 'compute' }
  }
  return { panelId, class: 'D', execution: null }
}

export function buildPanelCatalog({ dashboardHtml = '', libFileNames = [], libSources = null } = {}) {
  // Round 79: no-input compute panels get a schema-driven form from their
  // module FIELD_BANDS when the caller supplies lib sources (name -> text).
  const panels = extractPanelIds(dashboardHtml).map((id) => {
    const base = { ...classifyPanel(id, libFileNames), parameters: extractPanelParameterSchema(dashboardHtml, id) }
    if (base.execution === 'compute' && !base.parameters.length && libSources && base.module) {
      const src = libSources[base.module.replace(/^lib\//, '')]
      if (src) base.form = buildPanelFormModel({ panelId: id, parameters: [], fieldBands: parseFieldBands(src) })
    }
    return base
  })
  const counts = { A: 0, B: 0, C: 0, D: 0 }
  const executionCounts = { render: 0, compute: 0, none: 0 }
  for (const p of panels) {
    counts[p.class] += 1
    executionCounts[p.execution || 'none'] += 1
  }
  return {
    ok: true,
    total: panels.length,
    counts,
    executionCounts,
    executable: executionCounts.render + executionCounts.compute,
    wired: panels.filter((p) => p.class === 'A'),
    computeWired: panels.filter((p) => p.execution === 'compute'),
    panels,
  }
}
