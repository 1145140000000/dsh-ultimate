/**
 * Four-layer tool registration diagnostics & tool identity reconciliation
 * for DSH Creative Orchestrator (P0).
 *
 * Strictly separates:
 * - Layer A (definition): createTools() + compact meta-tools
 * - Layer B (pluginLifecycle): lifecycle.registerTool()
 * - Layer C (hostRegister): ctx.tools.register()
 * - Layer D (sessionVisibility): active host session tool list (never fabricated)
 */

import { PLUGIN_REGISTRY } from './plugin-registry.js'

const ORCHESTRATOR_REGISTRY_ENTRY = PLUGIN_REGISTRY.find(p => p.pluginId === 'dsh-creative-orchestrator')
export const ORCHESTRATOR_REGISTRY_IDS = Object.freeze([...(ORCHESTRATOR_REGISTRY_ENTRY?.toolIds || [])])

export function classifyCapabilityCategory(toolName) {
  const n = String(toolName || '')
  if (n.startsWith('creative_setup_')) return 'setup'
  if (n.startsWith('creative_director_') || n.startsWith('creative_visual_narrative_')) return 'director'
  if (n.startsWith('creative_video_timeline_') || n.startsWith('creative_timeline_')) return 'video-timeline'
  if (n.startsWith('creative_audio_') || n.startsWith('creative_beat_')) return 'audio'
  if (n.startsWith('creative_media_') || n.startsWith('creative_video_') || n.startsWith('creative_image_') || n.startsWith('creative_subtitle_')) return 'media-video'
  if (n.startsWith('creative_render_') || n.startsWith('creative_renderer_')) return 'render'
  if (n.startsWith('creative_quality_') || n.startsWith('creative_review_')) return 'quality-qa'
  if (n.startsWith('creative_task_') || n.startsWith('creative_worker_') || n.startsWith('creative_production_')) return 'task-worker'
  if (n.startsWith('creative_workflow_')) return 'workflow'
  if (n.startsWith('creative_plugin_')) return 'plugin-registry'
  if (n.startsWith('creative_catalog_') || n.startsWith('creative_tool_')) return 'catalog-dispatch'
  if (n.startsWith('creative_ollama_') || n.startsWith('creative_comfyui_') || n.startsWith('creative_external_') || n.startsWith('creative_companion_')) return 'external-provider'
  if (n.startsWith('creative_project_') || n.startsWith('creative_asset_') || n.startsWith('creative_prompt_') || n.startsWith('creative_knowledge_')) return 'project-asset'
  return 'orchestrator-misc'
}

function makeFailure({ toolId = null, toolName, stage, errorCode, errorSummary, recoverySuggestion }) {
  return {
    toolId,
    toolName: String(toolName || '<unknown>'),
    stage,
    errorCode,
    errorSummary: String(errorSummary || 'unknown error'),
    recoverySuggestion: String(recoverySuggestion || 'Check plugin logs and host ctx.tools.register availability.'),
  }
}

export function createToolRegistrationTracker({
  surface = 'full',
  hostRegisterAvailable = false,
  registryIds = ORCHESTRATOR_REGISTRY_IDS,
} = {}) {
  const definedMap = new Map()
  const duplicateDefinitions = []
  const invalidDefinitions = []
  const caseBuckets = new Map()

  const attemptedMap = new Map()
  const registeredMap = new Map()
  const skippedMap = new Map()
  const failures = []
  const warnings = []
  const metaTools = new Set(['creative_catalog_search', 'creative_tool_describe', 'creative_tool_invoke'])
  const compactDirectSet = new Set()
  const guidedToolSet = new Set(['creative_studio_director_hub','creative_studio_scene_compose','creative_studio_audio_mix','creative_studio_media_hub','creative_studio_render_hub','creative_deepseek_web_search','creative_asset_fetch_to_media','atomstudy_moodreel_distill','creative_studio_doctor'])
  const allDefinedNamesOrder = []

  let currentSurface = surface === 'guided' ? 'guided' : (surface === 'compact' ? 'compact' : 'full')
  let sessionObservation = {
    observed: false,
    sessionType: null,
    sessionVisibleNames: null,
    note: 'Session-level visibility can only be verified from an active DeepSeek Harness agent session.',
  }

  function recordDefinition(toolDef, { compactDirect = false, meta = false } = {}) {
    if (!toolDef || typeof toolDef.name !== 'string' || !toolDef.name.trim()) {
      const fail = makeFailure({
        toolName: toolDef?.name || '<invalid>',
        stage: 'A:definition',
        errorCode: 'definition-error',
        errorSummary: 'Tool definition is missing a valid string name.',
        recoverySuggestion: 'Ensure every entry returned by createTools() has a non-empty string name, parameters, and execute().',
      })
      invalidDefinitions.push(fail)
      failures.push(fail)
      return false
    }
    const name = toolDef.name
    if (typeof toolDef.execute !== 'function') {
      const fail = makeFailure({
        toolId: registryIds.includes(name) ? name : null,
        toolName: name,
        stage: 'A:definition',
        errorCode: 'definition-error',
        errorSummary: `Tool ${name} is missing an execute() function.`,
        recoverySuggestion: `Provide an async execute(args) handler for ${name}.`,
      })
      invalidDefinitions.push(fail)
      failures.push(fail)
      return false
    }
    if (definedMap.has(name)) {
      duplicateDefinitions.push(name)
      warnings.push(`Duplicate tool definition ignored: ${name}`)
      return false
    }
    const lower = name.toLowerCase()
    const bucket = caseBuckets.get(lower) || []
    bucket.push(name)
    caseBuckets.set(lower, bucket)

    definedMap.set(name, {
      name,
      meta: Boolean(meta || metaTools.has(name)),
      compactDirect: Boolean(compactDirect),
      hasParameters: Boolean(toolDef.parameters && typeof toolDef.parameters === 'object'),
    })
    allDefinedNamesOrder.push(name)
    if (compactDirect) compactDirectSet.add(name)
    return true
  }

  function recordAttempt(toolName, { stage = 'B:pluginLifecycle' } = {}) {
    if (!toolName) return
    attemptedMap.set(toolName, {
      toolName,
      stage,
      at: new Date().toISOString(),
    })
  }

  function recordSuccess(toolName, { disposerReturned = false, hostRegistered = false } = {}) {
    registeredMap.set(toolName, {
      toolName,
      hostRegistered: Boolean(hostRegistered),
      disposerReturned: Boolean(disposerReturned),
    })
    skippedMap.delete(toolName)
  }

  function recordSkipped(toolName, reason = 'not-on-current-surface') {
    if (!registeredMap.has(toolName)) {
      skippedMap.set(toolName, { toolName, reason })
    }
  }

  function recordFailure({ toolName, stage, errorCode, errorSummary, recoverySuggestion }) {
    const fail = makeFailure({
      toolId: registryIds.includes(toolName) ? toolName : null,
      toolName,
      stage,
      errorCode,
      errorSummary,
      recoverySuggestion,
    })
    failures.push(fail)
    return fail
  }

  function setSurface(nextSurface) {
    currentSurface = nextSurface === 'guided' ? 'guided' : (nextSurface === 'compact' ? 'compact' : 'full')
  }

  function setSessionVisibility({ sessionType = 'unknown', visibleNames = [] } = {}) {
    sessionObservation = {
      observed: true,
      sessionType,
      sessionVisibleNames: Array.isArray(visibleNames) ? [...visibleNames] : [],
      note: 'Observed from caller-supplied session tool list.',
    }
  }

  function getExpectedNames() {
    if (currentSurface === 'guided') return allDefinedNamesOrder.filter(n => guidedToolSet.has(n))
    if (currentSurface === 'compact') {
      return allDefinedNamesOrder.filter(n => compactDirectSet.has(n) || metaTools.has(n))
    }
    return allDefinedNamesOrder.filter(n => !metaTools.has(n))
  }

  function buildToolIdentityTable() {
    const sessionSet = sessionObservation.observed && Array.isArray(sessionObservation.sessionVisibleNames)
      ? new Set(sessionObservation.sessionVisibleNames)
      : null
    const regIdSet = new Set(registryIds)
    const rows = []

    for (const name of allDefinedNamesOrder) {
      const def = definedMap.get(name)
      const isMeta = Boolean(def?.meta)
      let toolDispatcher = 'direct'
      if (name === 'creative_catalog_search') toolDispatcher = 'catalog-discovery'
      else if (name === 'creative_tool_describe') toolDispatcher = 'dynamic-describe'
      else if (name === 'creative_tool_invoke') toolDispatcher = 'multiplexed'

      const toolSurface = isMeta
        ? 'compact-only'
        : (compactDirectSet.has(name) ? 'both' : 'full-only')

      let registrationStatus = 'skipped'
      if (registeredMap.has(name)) {
        registrationStatus = hostRegisterAvailable ? 'registered' : 'host-api-missing'
      } else if (failures.some(f => f.toolName === name)) {
        registrationStatus = 'failed'
      } else if (currentSurface === 'compact' && toolSurface === 'full-only') {
        registrationStatus = 'on-demand-compact'
      }

      const sessionVisibleName = sessionSet
        ? (sessionSet.has(name) ? name : null)
        : null

      rows.push({
        registryToolId: regIdSet.has(name) ? name : null,
        internalToolName: name,
        registeredToolName: registeredMap.has(name) ? name : null,
        toolDispatcher,
        sessionVisibleName,
        sessionVisibilityStatus: sessionSet ? (sessionVisibleName ? 'visible' : 'hidden-or-missing') : 'not-observable-from-plugin',
        capabilityCategory: classifyCapabilityCategory(name),
        toolSurface,
        registrationStatus,
      })
    }

    const unmappedRegistryIds = registryIds.filter(id => !definedMap.has(id))
    const caseCollisions = [...caseBuckets.entries()]
      .filter(([, names]) => names.length > 1)
      .map(([lower, names]) => ({ lower, names }))

    return {
      rows,
      anomalies: {
        duplicates: [...duplicateDefinitions],
        caseCollisions,
        missingFromDefinition: invalidDefinitions.map(x => x.toolName),
        unmappedRegistryIds,
      },
    }
  }

  function getReport({ includeIdentityTable = false } = {}) {
    const expectedNames = getExpectedNames()
    const registeredNames = [...registeredMap.keys()]
    const attemptedNames = [...attemptedMap.keys()]
    const table = buildToolIdentityTable()
    const byStatus = {}
    const byDispatcher = {}
    for (const row of table.rows) {
      byStatus[row.registrationStatus] = (byStatus[row.registrationStatus] || 0) + 1
      byDispatcher[row.toolDispatcher] = (byDispatcher[row.toolDispatcher] || 0) + 1
    }

    const report = {
      expectedCount: expectedNames.length,
      attemptedCount: attemptedNames.length,
      registeredCount: registeredNames.length,
      failedCount: failures.length,
      skippedCount: skippedMap.size,
      surface: currentSurface,
      registryIds: [...registryIds],
      internalNames: [...allDefinedNamesOrder],
      registeredNames,
      failures: failures.map(f => ({ ...f })),
      warnings: [...warnings],
      hostRegisterAvailable: Boolean(hostRegisterAvailable),
      registrationComplete: Boolean(
        hostRegisterAvailable &&
        failures.length === 0 &&
        expectedNames.every(name => registeredMap.has(name))
      ),
      layers: {
        A_definition: {
          definedCount: definedMap.size,
          invalidCount: invalidDefinitions.length,
          duplicateCount: duplicateDefinitions.length,
          caseCollisionCount: table.anomalies.caseCollisions.length,
        },
        B_pluginLifecycle: {
          attemptedCount: attemptedNames.length,
          attemptedNames,
        },
        C_hostRegister: {
          hostRegisterAvailable: Boolean(hostRegisterAvailable),
          registeredCount: registeredNames.length,
          disposerReturnedCount: [...registeredMap.values()].filter(x => x.disposerReturned).length,
          failedCount: failures.filter(f => f.stage.startsWith('C:')).length,
        },
        D_sessionVisibility: {
          ...sessionObservation,
        },
      },
      identityTableSummary: {
        totalRows: table.rows.length,
        byRegistrationStatus: byStatus,
        byDispatcher,
        anomalies: table.anomalies,
      },
    }
    if (includeIdentityTable) {
      report.identityTable = table.rows
    }
    return report
  }

  return {
    recordDefinition,
    recordAttempt,
    recordSuccess,
    recordSkipped,
    recordFailure,
    setSurface,
    setSessionVisibility,
    buildToolIdentityTable,
    getReport,
  }
}
