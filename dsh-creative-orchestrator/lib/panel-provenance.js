const PANEL_CLASSES = new Set(['A', 'B', 'C', 'D'])
const PROVENANCE_KINDS = new Set([
  'registered',
  'declared',
  'inline',
  'fragment',
])

function toIdSet(value) {
  if (value instanceof Set) return new Set([...value].map(String))
  if (Array.isArray(value)) return new Set(value.map(String))
  if (value instanceof Map) return new Set([...value.keys()].map(String))
  return new Set()
}

function lookup(value, id) {
  if (value instanceof Map) return value.get(id)
  if (value && typeof value === 'object') return value[id]
  return undefined
}

function sourceFileFor(sourceFileById, id) {
  const value = lookup(sourceFileById, id)
  return typeof value === 'string' && value.length ? value : null
}

function provenanceKindFor(id, sets) {
  if (sets.fragment.has(id)) return 'fragment'
  if (sets.inline.has(id)) return 'inline'
  if (sets.declared.has(id)) return 'declared'
  return 'registered'
}

function makeProbe(panel, probeResults) {
  const panelClass = PANEL_CLASSES.has(panel.class) ? panel.class : null
  const supplied = lookup(probeResults, String(panel.panelId))

  if (supplied && typeof supplied === 'object') {
    const suppliedStatus = supplied.status
    if (['ok', 'failed', 'skipped'].includes(suppliedStatus)) {
      return {
        status: suppliedStatus,
        panelClass: supplied.panelClass ?? panelClass,
        ...(supplied.reason ? { reason: String(supplied.reason) } : {}),
      }
    }

    if (typeof supplied.ok === 'boolean') {
      return {
        status: supplied.ok ? 'ok' : 'failed',
        panelClass,
        ...(supplied.reason || supplied.error
          ? { reason: String(supplied.reason || supplied.error) }
          : {}),
      }
    }
  }

  // A-class render capability is established by the wired-panel registry.
  if (panel.execution === 'render' || panel.capability?.status === 'available') {
    return { status: 'ok', panelClass }
  }

  // A resolved unavailable capability is a real negative result, not
  // a skipped probe. Pending capability still needs the async adapter probe.
  if (panel.capability?.status === 'unavailable') {
    return {
      status: 'failed',
      panelClass,
      reason: panel.capability.reason || 'capability-unavailable',
    }
  }

  return {
    status: 'skipped',
    panelClass,
    reason: 'Capability probe has not been resolved.',
  }
}

/**
 * Attach provenance and reconcile catalog panels against the template
 * inventory. Fragment records are counted separately and never become
 * catalog panel rows.
 *
 * `entries = unique + fragments`.
 * `unique` is the number of unique catalog panel IDs.
 * `fragments` is the number of unique inventory fragment IDs.
 */
export function buildPanelProvenance({
  panels = [],
  templateIds = [],
  dashboardIds = [],
  fragmentIds = [],
  sourceFileById = {},
  probeResults = null,
} = {}) {
  const sets = {
    declared: toIdSet(templateIds),
    inline: toIdSet(dashboardIds),
    fragment: toIdSet(fragmentIds),
  }

  const seen = new Set()
  const uniqueFragments = new Set(sets.fragment)
  const counts = { A: 0, B: 0, C: 0, D: 0 }
  const misclassified = []
  const resultPanels = []

  for (const panel of Array.isArray(panels) ? panels : []) {
    if (!panel || typeof panel !== 'object') continue

    const id = String(panel.panelId ?? '')
    if (!id || seen.has(id)) continue

    seen.add(id)

    const kind = provenanceKindFor(id, sets)
    const sourceFile = sourceFileFor(sourceFileById, id)

    if (PANEL_CLASSES.has(panel.class)) {
      counts[panel.class] += 1
    } else {
      misclassified.push({
        panelId: id,
        panelClass: panel.class ?? null,
        reason: 'Panel class is missing or is not one of A, B, C, D.',
      })
    }

    resultPanels.push({
      ...panel,
      provenance: {
        kind: PROVENANCE_KINDS.has(kind) ? kind : 'registered',
        sourceFile,
      },
      probe: makeProbe(panel, probeResults),
    })
  }

  const unique = seen.size
  const fragments = uniqueFragments.size

  return {
    panels: resultPanels,
    reconciliation: {
      entries: unique + fragments,
      unique,
      fragments,
      inline: [...sets.inline].filter((id) => seen.has(id)).length,
      counts,
    },
    misclassified,
  }
}

/**
 * Apply async adapter probe results after synchronous catalog construction.
 * Mutates only the supplied request-local catalog panel objects.
 */
export function attachPanelProbeResults(catalog, probeResults) {
  if (!catalog || !Array.isArray(catalog.panels)) return catalog

  for (const panel of catalog.panels) {
    const result = lookup(probeResults, String(panel.panelId))
    if (!result || typeof result !== 'object') continue

    const panelClass = PANEL_CLASSES.has(panel.class) ? panel.class : null

    if (['ok', 'failed', 'skipped'].includes(result.status)) {
      panel.probe = {
        status: result.status,
        panelClass: result.panelClass ?? panelClass,
        ...(result.reason ? { reason: String(result.reason) } : {}),
      }
    } else if (typeof result.ok === 'boolean') {
      panel.probe = {
        status: result.ok ? 'ok' : 'failed',
        panelClass,
        ...(result.reason || result.error
          ? { reason: String(result.reason || result.error) }
          : {}),
      }
    }
  }

  return catalog
}
