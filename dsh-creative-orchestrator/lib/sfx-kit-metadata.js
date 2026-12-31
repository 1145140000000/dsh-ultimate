/**
 * Third-party Reference Notice
 * - Referenced mechanisms: inspired by the structured CC0-1.0 SFX metadata schema approach of
 *   wyzowl/sfx-kit (durationMs, syncPointMs, license, useScenes/avoidScenes, mixGainDb, duckingDb,
 *   layeringHints, and optional pack manifest downloadState tracking).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. No external data tables
 *   copied, NO audio files bundled in the repository, and zero network calls. Planning/metadata only.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

export function sanitizeSfxKitParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function sanitizeStringList(list) {
  if (!Array.isArray(list)) return []
  return list
    .map((x) => sanitizeSfxKitParam(x, 48).toLowerCase())
    .filter(Boolean)
}

export const SFX_KIT_DEFAULTS = Object.freeze({
  categories: Object.freeze(['transition', 'emphasis', 'ambience', 'foley', 'ui']),
  validSampleRatesHz: Object.freeze([44100, 48000, 96000]),
  validBitDepths: Object.freeze([16, 24, 32]),
  defaultFps: 30,
  nearRepeatGapMs: 2500,
  ducking: Object.freeze({
    dialogueDuckDbRange: Object.freeze({ min: -12, max: -6 }),
    attackMsRange: Object.freeze({ min: 15, max: 80 }),
    releaseMsRange: Object.freeze({ min: 120, max: 400 }),
  }),
  peakHeadroomCeilingDb: -1.0,
  layerBandsDb: Object.freeze({
    foreground: Object.freeze({ min: -12, max: -3 }),
    background: Object.freeze({ min: -30, max: -16 }),
  }),
})

export function validateSfxEntry(entry = {}, opts = {}) {
  if (!isPlainObject(entry)) {
    return {
      status: 'not_evaluated',
      reason: 'invalid_entry_object',
      exportEligible: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const id = sanitizeSfxKitParam(entry.id ?? '', 64)
  const category = sanitizeSfxKitParam(entry.category ?? '', 32).toLowerCase()
  const durationMs = toFiniteNumber(entry.durationMs)
  const syncPointMs = toFiniteNumber(entry.syncPointMs)
  const sampleRateHz = toFiniteNumber(entry.sampleRateHz)
  const bitDepth = toFiniteNumber(entry.bitDepth)
  const license = sanitizeSfxKitParam(entry.license ?? '', 40)
  const source = sanitizeSfxKitParam(entry.source ?? '', 120)
  const checksum = sanitizeSfxKitParam(entry.checksum ?? '', 80)
  const useScenes = sanitizeStringList(entry.useScenes)
  const avoidScenes = sanitizeStringList(entry.avoidScenes)
  const mixGainDb = toFiniteNumber(entry.mixGainDb)
  const duckingDb = toFiniteNumber(entry.duckingDb)
  const layeringHints = sanitizeStringList(entry.layeringHints)

  if (!id || durationMs === null) {
    return {
      id: id || null,
      status: 'not_evaluated',
      reason: 'missing_required_id_or_duration',
      exportEligible: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const warnings = []
  if (durationMs < 0) {
    warnings.push({ type: 'negative_duration_ms', durationMs })
  }
  if (syncPointMs !== null) {
    if (syncPointMs < 0) warnings.push({ type: 'negative_sync_point_ms', syncPointMs })
    if (durationMs >= 0 && syncPointMs > durationMs) {
      warnings.push({ type: 'sync_point_exceeds_duration', syncPointMs, durationMs })
    }
  }
  if (sampleRateHz !== null && !SFX_KIT_DEFAULTS.validSampleRatesHz.includes(sampleRateHz)) {
    warnings.push({ type: 'abnormal_sample_rate_hz', sampleRateHz })
  }
  if (bitDepth !== null && !SFX_KIT_DEFAULTS.validBitDepths.includes(bitDepth)) {
    warnings.push({ type: 'abnormal_bit_depth', bitDepth })
  }

  const hasLicense = Boolean(license)
  if (!hasLicense) {
    warnings.push({ type: 'missing_license', message: '未登记许可，禁止进入导出清单' })
  }

  const exportEligible = hasLicense && durationMs >= 0 && !(syncPointMs !== null && syncPointMs > durationMs)

  return {
    id,
    category: category || null,
    durationMs,
    syncPointMs,
    sampleRateHz,
    bitDepth,
    license: license || null,
    licenseMeta: license
      ? { license, source: source || 'unspecified', checksum: checksum || 'pending_checksum' }
      : null,
    useScenes,
    avoidScenes,
    mixGainDb,
    duckingDb,
    layeringHints,
    exportEligible,
    status: warnings.length > 0 ? 'warning' : 'ok',
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function matchSfxForEvent(eventSpec = {}, catalog = [], opts = {}) {
  const ev = isPlainObject(eventSpec) ? eventSpec : {}
  const eventType = sanitizeSfxKitParam(ev.type ?? ev.eventType ?? '', 32).toLowerCase()
  const scene = sanitizeSfxKitParam(ev.scene ?? '', 48).toLowerCase()
  const eventMs = toFiniteNumber(ev.eventMs) ?? 0
  const recentUsage = Array.isArray(opts?.recentUsage) ? opts.recentUsage : []
  const nearGapMs = toFiniteNumber(opts?.nearRepeatGapMs) ?? SFX_KIT_DEFAULTS.nearRepeatGapMs

  const list = Array.isArray(catalog) ? catalog : []
  if (!eventType && !scene) {
    return {
      status: 'not_evaluated',
      reason: 'missing_event_type_and_scene',
      candidates: [],
      excluded: [],
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const candidates = []
  const excluded = []
  const warnings = []
  const seenIds = new Set()

  for (const raw of list) {
    const entry = validateSfxEntry(raw)
    if (!entry.id || entry.status === 'not_evaluated') continue
    if (seenIds.has(entry.id)) continue
    seenIds.add(entry.id)

    if (scene && entry.avoidScenes.includes(scene)) {
      excluded.push({
        id: entry.id,
        reason: `avoid_scene:${scene}`,
      })
      continue
    }

    let score = 0
    if (eventType && entry.category === eventType) score += 2
    if (scene && entry.useScenes.includes(scene)) score += 3
    if (score === 0) continue

    const recentHit = recentUsage.find(
      (u) =>
        isPlainObject(u) &&
        sanitizeSfxKitParam(u.id, 64) === entry.id &&
        Math.abs(eventMs - (toFiniteNumber(u.eventMs) ?? 0)) < nearGapMs
    )
    const nearRepeatWarning = Boolean(recentHit)
    if (nearRepeatWarning) {
      warnings.push({
        type: 'near_repeat_reuse',
        id: entry.id,
        eventMs,
        minGapMs: nearGapMs,
      })
    }

    candidates.push({
      id: entry.id,
      category: entry.category,
      score,
      exportEligible: entry.exportEligible,
      nearRepeatWarning,
    })
  }

  candidates.sort((a, b) => b.score - a.score)

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    eventType: eventType || null,
    scene: scene || null,
    candidates,
    excluded,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateSfxSyncAlignment(placement = {}, opts = {}) {
  const p = isPlainObject(placement) ? placement : {}
  const fps = toFiniteNumber(p.fps ?? opts?.fps) ?? SFX_KIT_DEFAULTS.defaultFps
  const frameMs = round2(1000 / fps)
  const eventMs = toFiniteNumber(p.eventMs)
  const syncPointMs = toFiniteNumber(p.syncPointMs)
  const durationMs = toFiniteNumber(p.durationMs)
  const actualTriggerMs = toFiniteNumber(p.actualTriggerMs)
  const nextEventMs = toFiniteNumber(p.nextEventMs)

  if (eventMs === null || syncPointMs === null) {
    return {
      status: 'not_evaluated',
      reason: 'missing_event_ms_or_sync_point_ms',
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const startMs = round2(eventMs - syncPointMs)
  const needsPreRoll = startMs < 0
  const offsetMs =
    actualTriggerMs !== null
      ? round2((actualTriggerMs + syncPointMs) - eventMs)
      : 0
  const offsetExceeded = Math.abs(offsetMs) > frameMs
  const tailEndMs = durationMs !== null ? round2(startMs + durationMs) : null
  const tailOverlapMs =
    tailEndMs !== null && nextEventMs !== null && tailEndMs > nextEventMs
      ? round2(tailEndMs - nextEventMs)
      : 0

  const warnings = []
  if (offsetExceeded) {
    warnings.push({ type: 'sync_offset_exceeds_1_frame', offsetMs, frameMs })
  }
  if (needsPreRoll) {
    warnings.push({ type: 'negative_start_needs_preroll', startMs })
  }
  if (tailOverlapMs > 0) {
    warnings.push({ type: 'tail_overlaps_next_event', tailOverlapMs })
  }

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    fps,
    frameMs,
    eventMs,
    syncPointMs,
    startMs,
    needsPreRoll,
    offsetMs,
    offsetExceeded,
    tailEndMs,
    tailOverlapMs,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function planSfxMix(placements = [], opts = {}) {
  const list = Array.isArray(placements) ? placements.filter(isPlainObject) : []
  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_placements',
      rendersAudio: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const ceilingDb = toFiniteNumber(opts?.peakHeadroomCeilingDb) ?? SFX_KIT_DEFAULTS.peakHeadroomCeilingDb
  const warnings = []

  // Sum linear amplitude proxy for concurrent layers
  let linearSum = 0
  const planned = list.map((p, idx) => {
    const gainDb = toFiniteNumber(p.mixGainDb) ?? -12
    const layer = sanitizeSfxKitParam(p.layer ?? 'foreground', 24).toLowerCase() === 'background'
      ? 'background'
      : 'foreground'
    const band = SFX_KIT_DEFAULTS.layerBandsDb[layer]
    const layerOutOfBand = gainDb < band.min || gainDb > band.max
    if (layerOutOfBand) {
      warnings.push({ type: 'layer_gain_out_of_band', index: idx, layer, gainDb, band })
    }

    const attackMs = toFiniteNumber(p.duckAttackMs) ?? 30
    const releaseMs = toFiniteNumber(p.duckReleaseMs) ?? 220
    if (p.hasDialogue === true) {
      if (attackMs < 15 || attackMs > 80) warnings.push({ type: 'duck_attack_out_of_band', index: idx, attackMs })
      if (releaseMs < 120 || releaseMs > 400) warnings.push({ type: 'duck_release_out_of_band', index: idx, releaseMs })
    }

    const appliedGainDb = p.hasDialogue === true
      ? round2(gainDb + (toFiniteNumber(p.duckingDb) ?? -8))
      : gainDb
    linearSum += Math.pow(10, appliedGainDb / 20)

    return {
      id: sanitizeSfxKitParam(p.id ?? `sfx-${idx + 1}`, 64),
      layer,
      baseGainDb: gainDb,
      appliedGainDb,
      ducked: p.hasDialogue === true,
      duckAttackMs: attackMs,
      duckReleaseMs: releaseMs,
    }
  })

  const estimatedPeakDb = round2(20 * Math.log10(Math.max(1e-6, linearSum)))
  const peakHeadroomWarn = estimatedPeakDb > ceilingDb
  if (peakHeadroomWarn) {
    warnings.push({ type: 'peak_headroom_warn', estimatedPeakDb, ceilingDb })
  }

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    rendersAudio: false,
    estimatedPeakDb,
    ceilingDb,
    peakHeadroomWarn,
    layers: planned,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateSfxPackManifest(manifest = {}, entries = []) {
  const m = isPlainObject(manifest) ? manifest : {}
  const stateRaw = sanitizeSfxKitParam(m.downloadState ?? 'not_downloaded', 24).toLowerCase()
  const downloadState = ['not_downloaded', 'present', 'verified'].includes(stateRaw)
    ? stateRaw
    : 'not_downloaded'
  const available = downloadState === 'present' || downloadState === 'verified'
  const list = Array.isArray(entries) ? entries.filter(isPlainObject) : []

  const entryStates = list.map((e) => ({
    id: sanitizeSfxKitParam(e.id ?? '', 64) || null,
    available,
    status: available ? 'ok' : 'not_evaluated',
    reason: available ? null : 'pack_not_downloaded',
  }))

  return {
    status: available ? 'ok' : 'not_evaluated',
    name: sanitizeSfxKitParam(m.name ?? '', 64) || null,
    version: sanitizeSfxKitParam(m.version ?? '', 32) || null,
    license: sanitizeSfxKitParam(m.license ?? '', 40) || null,
    fileCount: toFiniteNumber(m.fileCount),
    totalBytes: toFiniteNumber(m.totalBytes),
    checksum: sanitizeSfxKitParam(m.checksum ?? '', 80) || null,
    downloadState,
    available,
    entryStates,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildSfxKitSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const catalog = Array.isArray(spec.catalog) ? spec.catalog : []
  const placements = Array.isArray(spec.placements) ? spec.placements : []
  const validatedCatalog = catalog.map((e) => validateSfxEntry(e, opts))
  const match = spec.eventSpec ? matchSfxForEvent(spec.eventSpec, catalog, opts) : null
  const sync = spec.syncPlacement ? evaluateSfxSyncAlignment(spec.syncPlacement, opts) : null
  const mix = planSfxMix(placements, opts)
  const pack = spec.manifest ? evaluateSfxPackManifest(spec.manifest, catalog) : null

  return {
    version: '3.0.122',
    module: 'sfx-kit-metadata',
    bundlesAudio: false,
    advisoryOnly: true,
    hardBlock: false,
    defaults: SFX_KIT_DEFAULTS,
    evaluation: {
      catalogCount: validatedCatalog.length,
      validatedCatalog,
      match,
      sync,
      mix,
      pack,
    },
  }
}
