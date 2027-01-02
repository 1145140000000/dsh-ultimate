import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { extractPanelParameterSchema } from './panel-result-render.js'
import { parseFieldBands, buildPanelFormModel } from './panel-form.js'
import { buildPanelProvenance } from './panel-provenance.js'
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


export function buildPanelCatalog({
  dashboardHtml = '',
  panelTemplates,
  libFileNames = [],
  libSources = null,
  inventory = null,
  fragmentIds = null,
  sourceFileById = null,
  probeResults = null,
} = {}) {
  if (panelTemplates == null) {
    throw new TypeError(
      'buildPanelCatalog requires decoded panelTemplates',
    )
  }

  const entries = panelTemplates instanceof Map
    ? [...panelTemplates.entries()]
    : Object.entries(panelTemplates)

  const templates = new Map()

  for (const [id, template] of entries) {
    if (!/^[A-Za-z0-9]+Panel$/.test(id)) {
      throw new TypeError(`Invalid panel template id: ${id}`)
    }

    if (typeof template !== 'string' || !template.includes(`id="${id}"`)) {
      throw new Error(`Invalid decoded panel template: ${id}`)
    }

    if (templates.has(id)) {
      throw new Error(`Duplicate panel template: ${id}`)
    }

    templates.set(id, template)
  }

  // GPT r60 A-class patch: catalog = shard templates ∪ dashboard inline
  // panels, deduped by ID (total 3370, updatePanel sole nonexec).
  const dashboardIds = extractPanelIds(dashboardHtml)

  const allPanelIds = [...new Set([
    ...templates.keys(),
    ...dashboardIds,
  ])].sort()

  let panels = allPanelIds.map((id) => {
    const parameterSource = templates.has(id)
      ? templates.get(id)
      : String(dashboardHtml)
  
    const classified = classifyPanel(id, libFileNames)
    const candidateExecution = classified.execution || null
  
    const base = {
      ...classified,
      candidateExecution,
      execution: classified.class === 'A' ? 'render' : null,
      capability: classified.class === 'A'
        ? {
            status: 'available',
            reason: null,
            module: null,
            entry: null,
          }
        : candidateExecution === 'compute'
          ? {
              status: 'pending',
              reason: null,
              module: classified.module || null,
              entry: null,
            }
          : {
              status: 'unavailable',
              reason: classified.excludedReason ? 'excluded' : 'module-missing',
              module: classified.module || null,
              entry: null,
            },
      parameters: extractPanelParameterSchema(parameterSource, id),
    }
  
    // FIELD_BANDS forms are candidate metadata. They do not imply that
    // the module can actually be imported or executed.
    if (
      candidateExecution === 'compute' &&
      !base.parameters.length &&
      libSources &&
      base.module
    ) {
      const src = libSources[base.module.replace(/^lib\//, '')]
  
      if (src) {
        base.form = buildPanelFormModel({
          panelId: id,
          parameters: [],
          fieldBands: parseFieldBands(src),
        })
      }
    }
  
    return base
  })

  const inventoryTemplateIds = inventory?.templates instanceof Map
    ? [...inventory.templates.keys()]
    : [...templates.keys()]
  const inventoryFragmentIds = fragmentIds != null
    ? fragmentIds
    : inventory?.fragments instanceof Map
      ? [...inventory.fragments.keys()]
      : []
  const inventorySourceFiles = new Map()
  if (inventory?.templates instanceof Map) {
    for (const [id, record] of inventory.templates) {
      if (record?.sourceFile) inventorySourceFiles.set(id, record.sourceFile)
    }
  }
  if (inventory?.fragments instanceof Map) {
    for (const [id, record] of inventory.fragments) {
      if (record?.sourceFile) inventorySourceFiles.set(id, record.sourceFile)
    }
  }
  if (sourceFileById instanceof Map) {
    for (const [id, sourceFile] of sourceFileById) inventorySourceFiles.set(id, sourceFile)
  } else if (sourceFileById && typeof sourceFileById === 'object') {
    for (const [id, sourceFile] of Object.entries(sourceFileById)) inventorySourceFiles.set(id, sourceFile)
  }
  const provenanceResult = buildPanelProvenance({
    panels,
    templateIds: inventoryTemplateIds,
    dashboardIds: allPanelIds.filter((id) => !templates.has(id)),
    fragmentIds: inventoryFragmentIds,
    sourceFileById: inventorySourceFiles,
    probeResults,
  })
  panels = provenanceResult.panels

  const counts = { A: 0, B: 0, C: 0, D: 0 }
  const executionCounts = { render: 0, compute: 0, none: 0 }
  
  for (const panel of panels) {
    counts[panel.class] += 1
    executionCounts[panel.execution || 'none'] += 1
  }
  
  return {
    ok: true,
    total: panels.length,
    counts,
    executionCounts,
    executable: executionCounts.render + executionCounts.compute,
    wired: panels.filter(panel => panel.execution === 'render'),
    computeWired: panels.filter(panel => panel.execution === 'compute'),
    panels,
    reconciliation: provenanceResult.reconciliation,
    misclassified: provenanceResult.misclassified,
  }
}

// r71 (GPT): request-level shallow clone + serialized response cache.
// Adaptation: actual catalog shape has executable as a number and
// capability {status,reason,module,entry}; signature covers those fields.
const panelCatalogIdentity = new WeakMap()
const serializedPanelCatalogCache = new Map()
const SERIALIZED_PANEL_CATALOG_CACHE_LIMIT = 8
const serializedPanelCatalogBufferCache = new Map()
const SERIALIZED_PANEL_CATALOG_BUFFER_CACHE_LIMIT = 8

function rememberSerializedPanelCatalogBuffer(body) {
  let buffer = serializedPanelCatalogBufferCache.get(body)
  if (buffer) {
    serializedPanelCatalogBufferCache.delete(body)
    serializedPanelCatalogBufferCache.set(body, buffer)
    return buffer
  }
  buffer = Buffer.from(body, 'utf8')
  serializedPanelCatalogBufferCache.set(body, buffer)
  while (serializedPanelCatalogBufferCache.size > SERIALIZED_PANEL_CATALOG_BUFFER_CACHE_LIMIT) {
    serializedPanelCatalogBufferCache.delete(serializedPanelCatalogBufferCache.keys().next().value)
  }
  return buffer
}

// r76 (GPT): compute-only clone; saved panels copy-on-write in
// attachPanelCatalogSavedValues(). Adaptation: clone clears savedValues
// (r75 behaviour) so a polluted source can never leak into a request.
function clonePanelForRequest(panel) {
  return {
    ...panel,
    capability: panel.capability
      ? { ...panel.capability }
      : panel.capability,
    savedValues: undefined,
  }
}

function clonePanelCatalogForRequest(source, identity) {
  const panels = source.panels.map(panel => (
    panel.candidateExecution === 'compute'
      ? clonePanelForRequest(panel)
      : panel
  ))
  const catalog = {
    ...source,
    counts: { ...source.counts },
    executionCounts: { ...source.executionCounts },
    panels,
    savedValues: undefined,
    savedValuesRevision: undefined,
    capabilityRevision: undefined,
    wired: [],
    computeWired: [],
    staticFingerprint: identity,
  }
  recountPanelCatalog(catalog)
  panelCatalogIdentity.set(catalog, identity)
  return catalog
}

export function attachPanelCatalogSavedValues(catalog, savedPanels) {
  if (!catalog || !Array.isArray(catalog.panels)) {
    throw new TypeError('Invalid panel catalog')
  }

  const values = savedPanels && typeof savedPanels === 'object'
    ? savedPanels
    : {}

  const indexById = new Map()

  for (let i = 0; i < catalog.panels.length; i++) {
    indexById.set(catalog.panels[i].panelId, i)
  }

  let changed = false

  for (const [panelId, index] of indexById) {
    const current = catalog.panels[index]
    const hasIncomingValue = Object.prototype.hasOwnProperty.call(values, panelId)
    const hasCurrentValue = Object.prototype.hasOwnProperty.call(current, 'savedValues') && current.savedValues !== undefined
    if (!hasIncomingValue && !hasCurrentValue) continue
    let panel = current
    if (panel.candidateExecution !== 'compute') {
      panel = clonePanelForRequest(panel)
      catalog.panels[index] = panel
    }
    if (hasIncomingValue) panel.savedValues = values[panelId]
    else delete panel.savedValues
    changed = true
  }

  catalog.savedValues = values
  catalog.savedValuesRevision = panelCatalogValueRevision(values)

  if (changed) {
    // wired / computeWired 必须指向更新后的 panels 对象。
    recountPanelCatalog(catalog)
  }

  return catalog
}

function panelCatalogResponseSignature(catalog) {
  return JSON.stringify({
    staticFingerprint: catalog.staticFingerprint || null,
    capabilityRevision: catalog.capabilityRevision || null,
    savedValuesRevision: catalog.savedValuesRevision || panelCatalogValueRevision(catalog.savedValues),
    counts: catalog.counts,
    executionCounts: catalog.executionCounts,
    executable: catalog.executable,
    wired: (catalog.wired || []).map(panel => panel.panelId),
    computeWired: (catalog.computeWired || []).map(panel => panel.panelId),
  })
}

export function serializePanelCatalogResponse(catalog) {
  const identity = panelCatalogIdentity.get(catalog) || catalog.staticFingerprint
  if (!identity) return JSON.stringify(catalog)
  if (!catalog.capabilityRevision) {
    catalog.capabilityRevision = computePanelCapabilityRevision(catalog)
  }
  const key = `${identity}:${panelCatalogResponseSignature(catalog)}`
  const cached = serializedPanelCatalogCache.get(key)
  if (cached !== undefined) {
    serializedPanelCatalogCache.delete(key)
    serializedPanelCatalogCache.set(key, cached)
    return cached
  }
  const body = JSON.stringify(catalog)
  serializedPanelCatalogCache.set(key, body)
  while (serializedPanelCatalogCache.size > SERIALIZED_PANEL_CATALOG_CACHE_LIMIT) {
    serializedPanelCatalogCache.delete(serializedPanelCatalogCache.keys().next().value)
  }
  return body
}

export function serializePanelCatalogResponseBuffer(catalog) {
  return rememberSerializedPanelCatalogBuffer(serializePanelCatalogResponse(catalog))
}

export function computePanelCapabilityRevision(catalog) {
  const hash = createHash('sha256')
  for (const panel of catalog?.panels || []) {
    if (panel.candidateExecution !== 'compute') continue
    hash.update(JSON.stringify([
      panel.panelId, panel.execution || null, panel.backend || null,
      panel.operation || null, panel.module || null, panel.entry || null,
      panel.capability?.status || null, panel.capability?.reason || null,
      panel.capability?.module || null, panel.capability?.entry || null,
      panel.capability?.error || null,
    ]))
    hash.update('\n')
  }
  return hash.digest('hex')
}

export function panelCatalogValueRevision(value) {
  return createHash('sha256').update(JSON.stringify(value ?? null)).digest('hex')
}

export function recountPanelCatalog(catalog) {
  catalog.counts = { A: 0, B: 0, C: 0, D: 0 }
  catalog.executionCounts = { render: 0, compute: 0, none: 0 }
  for (const panel of catalog.panels) {
    if (Object.prototype.hasOwnProperty.call(catalog.counts, panel.class)) {
      catalog.counts[panel.class] += 1
    }
    const execution = panel.execution || 'none'
    if (!Object.prototype.hasOwnProperty.call(catalog.executionCounts, execution)) {
      throw new Error(`Unknown panel execution type: ${execution}`)
    }
    catalog.executionCounts[execution] += 1
  }
  catalog.total = catalog.panels.length
  catalog.executable = catalog.executionCounts.render + catalog.executionCounts.compute
  catalog.wired = catalog.panels.filter(panel => panel.execution === 'render')
  catalog.computeWired = catalog.panels.filter(panel => panel.execution === 'compute')
  catalog.capabilityRevision = computePanelCapabilityRevision(catalog)
  return catalog
}

/**
 * Resolve candidate compute panels against the same live executor used by
 * panel submissions.
 *
 * Concurrency is bounded by workerCount. A timed-out describe keeps its
 * worker occupied until its underlying promise settles. This is deliberate:
 * Promise.race does not cancel dynamic import().
 *
 * The route has a global budget. Any queued/in-flight item not resolved by
 * that deadline becomes unavailable/describe-timeout, never pending.
 */
export async function resolvePanelCatalogCapabilities(
  catalog,
  adapter,
  {
    workerCount = 8,
    itemTimeoutMs = 1500,
    totalTimeoutMs = 20000,
  } = {},
) {
  if (!catalog || !Array.isArray(catalog.panels)) {
    throw new TypeError(
      'resolvePanelCatalogCapabilities requires a panel catalog',
    )
  }

  if (!adapter || typeof adapter.describePanel !== 'function') {
    throw new TypeError(
      'resolvePanelCatalogCapabilities requires a panel adapter',
    )
  }

  for (const [name, value] of Object.entries({
    workerCount,
    itemTimeoutMs,
    totalTimeoutMs,
  })) {
    if (!Number.isInteger(value) || value < 1) {
      throw new TypeError(`${name} must be a positive integer`)
    }
  }

  const candidates = catalog.panels.filter(
    panel => panel.candidateExecution === 'compute',
  )

  if (candidates.length === 0) return recountPanelCatalog(catalog)

  let nextIndex = 0
  let finished = false

  const markUnavailable = (panel, reason, error = null) => {
    panel.execution = null
    panel.backend = null
    panel.operation = null
    panel.entry = null
    panel.capability = {
      status: 'unavailable',
      reason,
      module: panel.module || null,
      entry: null,
    }

    if (error) panel.capability.error = String(error)
  }

  const resolveOne = async (panel) => {
    let timer

    // This promise is the actual underlying operation. It is intentionally
    // retained and awaited by the worker even if the public result times out.
    const underlying = Promise.resolve().then(
      () => adapter.describePanel(panel.panelId),
    )

    const timeout = new Promise(resolve => {
      timer = setTimeout(() => {
        resolve({ kind: 'timeout' })
      }, itemTimeoutMs)
    })

    const outcome = await Promise.race([
      underlying.then(
        value => ({ kind: 'result', value }),
        error => ({ kind: 'error', error }),
      ),
      timeout,
    ])

    clearTimeout(timer)

    if (finished) return

    if (outcome.kind === 'timeout') {
      // Do not release the worker slot while import/describe is still live.
      markUnavailable(panel, 'describe-timeout')
      await underlying.catch(() => {})
      return
    }

    if (outcome.kind === 'error') {
      markUnavailable(
        panel,
        'describe-failed',
        outcome.error?.message || outcome.error,
      )
      return
    }

    const described = outcome.value
    const capability = described?.capability

    if (
      described?.ok === true &&
      capability?.status === 'available' &&
      typeof capability.entry === 'string' &&
      capability.entry.length > 0
    ) {
      panel.execution = 'compute'
      panel.backend = 'panel-compute'
      panel.operation = 'compute'
      panel.module =
        capability.module || described.module || panel.module || null
      panel.entry = capability.entry
      panel.capability = {
        status: 'available',
        reason: null,
        module: panel.module,
        entry: panel.entry,
      }
      return
    }

    markUnavailable(
      panel,
      capability?.reason || 'describe-failed',
      described?.error || null,
    )

    if (capability?.module) {
      panel.capability.module = capability.module
    }
  }

  const worker = async () => {
    while (!finished) {
      const index = nextIndex++
      if (index >= candidates.length) return
      await resolveOne(candidates[index])
    }
  }

  let globalTimer
  const workersPromise = Promise.all(
    Array.from({ length: Math.min(workerCount, candidates.length) }, () => worker()),
  )
  const outcome = await Promise.race([
    workersPromise.then(() => 'completed'),
    new Promise(resolve => {
      // Not unref'd: if every worker is stuck on a handle-less promise,
      // this timer is the only thing that can settle the route budget.
      globalTimer = setTimeout(() => resolve('total-timeout'), totalTimeoutMs)
    }),
  ])
  clearTimeout(globalTimer)
  finished = true

  // Anything not completed by the route deadline must be terminal in the
  // response; late describe results must not mutate it (finished guard).
  for (const panel of candidates) {
    if (panel.capability?.status === 'pending') {
      markUnavailable(panel, outcome === 'total-timeout' ? 'total-timeout' : 'describe-incomplete')
    }
  }

  // Worker promises are intentionally not awaited here: an import may never
  // settle, and waiting would defeat route-level timeout isolation.
  void Promise.allSettled([workersPromise])

  return recountPanelCatalog(catalog)
}

const panelCatalogStaticCache = new Map()

function statFingerprint(filePath) {
  try {
    const stat = fs.statSync(filePath, { bigint: true })
    return [
      String(stat.dev),
      String(stat.ino),
      String(stat.size),
      String(stat.mtimeNs ?? stat.mtimeMs),
    ].join(':')
  } catch {
    return 'missing'
  }
}

function directoryFingerprint(directory, extension = '.js') {
  let names = []

  try {
    names = fs.readdirSync(directory)
      .filter(name => name.endsWith(extension))
      .sort()
  } catch {
    return 'missing'
  }

  const rows = names.map(name => (
    `${name}:${statFingerprint(path.join(directory, name))}`
  ))

  return createHash('sha256').update(rows.join('\n')).digest('hex')
}

function directoryNamesFingerprint(directory, extension = '.js') {
  let names = []
  try {
    names = fs.readdirSync(directory).filter(name => name.endsWith(extension)).sort()
  } catch { return 'missing' }
  let directoryStat = 'unknown'
  try {
    const stat = fs.statSync(directory, { bigint: true })
    directoryStat = [String(stat.dev), String(stat.ino), String(stat.mtimeNs ?? stat.mtimeMs)].join(':')
  } catch { return 'missing' }
  return createHash('sha256').update(directoryStat).update('\0').update(names.join('\0')).digest('hex')
}

function fileSetFingerprint(filePaths) {
  const rows = [...filePaths].sort().map(filePath => (
    `${filePath}:${statFingerprint(filePath)}`
  ))

  return createHash('sha256').update(rows.join('\n')).digest('hex')
}

function catalogInputFingerprint({
  dashboardHtml,
  uiDir,
  libDir,
}) {
  const dashboard = createHash('sha256')
    .update(String(dashboardHtml))
    .digest('hex')
  const shards = directoryFingerprint(uiDir, '.js')
  // r74: lib classification depends on filenames only; per-file stat of
  // 700+ modules per hot request is waste. Module content changes are
  // caught by registry module fingerprint. UI shards keep stat checks
  // (few files, content matters for templates).
  const libs = directoryNamesFingerprint(libDir, '.js')

  return createHash('sha256')
    .update([dashboard, shards, libs].join('\n'))
    .digest('hex')
}

function readCandidateLibSources(catalog, libDir) {
  const needed = new Set()

  for (const panel of catalog.panels) {
    if (
      panel.candidateExecution === 'compute' &&
      (!panel.parameters || panel.parameters.length === 0) &&
      panel.module
    ) {
      needed.add(path.basename(panel.module))
    }
  }

  const sources = {}

  for (const name of needed) {
    try {
      sources[name] = fs.readFileSync(path.join(libDir, name), 'utf8')
    } catch {
      // Missing/unreadable source means no generated form metadata.
    }
  }

  return sources
}

/**
 * Return a fresh mutable catalog based on cached static inputs.
 *
 * Capability is deliberately not stored in this cache. Every caller must
 * resolve against its current adapter before sending the route response.
 */
export async function getStaticPanelCatalog({
  uiDir,
  libDir,
  loadDashboardHtml,
  loadTemplates,
  loadInventory,
}) {
  if (
    typeof uiDir !== 'string' ||
    typeof libDir !== 'string' ||
    typeof loadDashboardHtml !== 'function' ||
    typeof loadTemplates !== 'function'
  ) {
    throw new TypeError(
      'getStaticPanelCatalog requires uiDir, libDir and loaders',
    )
  }

  // Read the exact HTML content that the route will use.
  // The caller owns resource resolution; this helper does not assume a path.
  const dashboardHtml = await loadDashboardHtml()

  if (typeof dashboardHtml !== 'string') {
    throw new TypeError('loadDashboardHtml must return a string')
  }

  const fingerprint = catalogInputFingerprint({
    dashboardHtml,
    uiDir,
    libDir,
  })

  const cacheKey = `${uiDir}\n${libDir}`
  const cached = panelCatalogStaticCache.get(cacheKey)

  if (cached?.fingerprint === fingerprint) {
    return clonePanelCatalogForRequest(cached.catalog, cached.fingerprint)
  }

  const inventory = typeof loadInventory === 'function' ? await loadInventory() : null
  const panelTemplates = inventory
    ? new Map([...inventory.templates].map(([id, record]) => [id, record.template]))
    : await loadTemplates()
  const libFileNames = fs.readdirSync(libDir)
    .filter(name => name.endsWith('.js'))

  // First build discovers candidate modules and parameter schemas. Read only
  // source files needed to build fallback FIELD_BANDS form metadata.
  const preliminary = buildPanelCatalog({
    dashboardHtml,
    panelTemplates,
    libFileNames,
    inventory,
  })

  const libSources = readCandidateLibSources(preliminary, libDir)

  const catalog = buildPanelCatalog({
    dashboardHtml,
    panelTemplates,
    libFileNames,
    libSources,
    inventory,
  })

  // Avoid storing mutable objects that route handlers can enrich.
  catalog.staticFingerprint = fingerprint
  panelCatalogStaticCache.set(cacheKey, {
    fingerprint,
    catalog,
  })

  return clonePanelCatalogForRequest(catalog, fingerprint)
}

/** Test-only cache reset; not exposed as a route or production tool. */
export function clearPanelCatalogStaticCacheForTests() {
  panelCatalogStaticCache.clear()
  serializedPanelCatalogCache.clear()
}
