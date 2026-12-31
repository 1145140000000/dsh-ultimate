/**
 * Third-party Reference Notice
 * - Referenced mechanisms: multi-language dubbing isochrony ratio grading & pause/split planning,
 *   lipsync/avatar backend fallback chains with explicit downgrade disclosure & ±40ms AV sync
 *   checks, and 3-tier shot-cut cascade planning with minimum-duration & soft-transition filtering.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, model weights, network calls, or external process execution).
 * - Date: 2026-12-29
 */

export const LIPSYNC_TASKS = Object.freeze(['lipsync', 'avatar'])
export const KNOWN_OPEN_LICENSES = Object.freeze([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'CC-BY-4.0',
  'CC0-1.0',
  'MPL-2.0',
])
export const SOFT_TRANSITION_TYPES = Object.freeze(['dissolve', 'fade', 'crossfade', 'wipe'])
export const DEFAULT_LIPSYNC_TOLERANCE_MS = 40
export const DEFAULT_MIN_SHOT_DUR_SEC = 0.8

export function sanitizeDubParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function countSpeakableChars(text) {
  return String(text ?? '')
    .replace(/\s+/g, '')
    .length
}

export function planDubIsochrony(segment = {}, opts = {}) {
  const seg = isPlainObject(segment) ? segment : {}
  const cfg = isPlainObject(opts) ? opts : {}

  const okMin = typeof cfg.okMin === 'number' && Number.isFinite(cfg.okMin) ? cfg.okMin : 0.85
  const okMax = typeof cfg.okMax === 'number' && Number.isFinite(cfg.okMax) ? cfg.okMax : 1.15
  const adjustMin = typeof cfg.adjustMin === 'number' && Number.isFinite(cfg.adjustMin) ? cfg.adjustMin : 0.7
  const adjustMax = typeof cfg.adjustMax === 'number' && Number.isFinite(cfg.adjustMax) ? cfg.adjustMax : 1.3

  const srcText = sanitizeDubParam(seg.srcText, 400)
  const tgtText = sanitizeDubParam(seg.tgtText, 400)
  const srcDurSec =
    typeof seg.srcDurSec === 'number' && Number.isFinite(seg.srcDurSec) && seg.srcDurSec > 0
      ? Number(seg.srcDurSec)
      : null
  const speakingRateCps =
    typeof seg.speakingRateCps === 'number' &&
    Number.isFinite(seg.speakingRateCps) &&
    seg.speakingRateCps > 0
      ? Number(seg.speakingRateCps)
      : null

  if (srcDurSec === null || speakingRateCps === null) {
    return {
      status: 'not_evaluated',
      grade: 'not_evaluated',
      reason: speakingRateCps === null ? 'missing_speaking_rate_sample' : 'invalid_src_duration',
      srcText,
      tgtText,
      srcDurSec,
      speakingRateCps,
      tgtCharCount: countSpeakableChars(tgtText),
      tgtEstDurSec: null,
      ratio: null,
      pausePlan: { needed: false, totalPadSec: 0, slots: [] },
      splitSuggestion: null,
    }
  }

  const tgtCharCount = countSpeakableChars(tgtText)
  const tgtEstDurSec = Number((tgtCharCount / speakingRateCps).toFixed(3))
  const ratio = Number((tgtEstDurSec / srcDurSec).toFixed(3))

  let grade = 'rewrite'
  if (ratio >= okMin && ratio <= okMax) grade = 'ok'
  else if (ratio >= adjustMin && ratio <= adjustMax) grade = 'adjust'

  let pausePlan = { needed: false, totalPadSec: 0, slots: [] }
  if (ratio < 1) {
    const slack = Number((srcDurSec - tgtEstDurSec).toFixed(3))
    const head = Number((slack * 0.25).toFixed(3))
    const mid = Number((slack * 0.5).toFixed(3))
    const tail = Number((slack - head - mid).toFixed(3))
    pausePlan = {
      needed: slack > 0.05,
      totalPadSec: slack,
      slots:
        slack > 0.05
          ? [
              { position: 'lead', sec: head },
              { position: 'mid_clause', sec: mid },
              { position: 'tail', sec: tail },
            ]
          : [],
    }
  }

  let splitSuggestion = null
  if (ratio > adjustMax) {
    const parts = Math.max(2, Math.ceil(ratio / okMax))
    splitSuggestion = {
      recommended: true,
      parts,
      maxCharsPerPart: Math.ceil(tgtCharCount / parts),
      reason: 'tgt_est_duration_exceeds_adjust_threshold',
    }
  }

  return {
    status: 'evaluated',
    grade,
    reason: null,
    srcText,
    tgtText,
    srcDurSec,
    speakingRateCps,
    tgtCharCount,
    tgtEstDurSec,
    ratio,
    thresholds: { okMin, okMax, adjustMin, adjustMax },
    pausePlan,
    splitSuggestion,
  }
}

export function validateLipsyncBackend(entry = {}) {
  const e = isPlainObject(entry) ? entry : {}
  const violations = []

  const name = sanitizeDubParam(e.name, 64)
  if (!name) violations.push({ field: 'name', reason: 'missing_name' })

  const license = sanitizeDubParam(e.license, 40)
  const lowerLicense = license.toLowerCase()
  const isKnown = KNOWN_OPEN_LICENSES.some((l) => l.toLowerCase() === lowerLicense)
  if (!license || lowerLicense === 'unknown' || !isKnown) {
    violations.push({ field: 'license', reason: 'unknown_or_missing_license' })
  }

  const task = sanitizeDubParam(e.task, 24)
  if (!LIPSYNC_TASKS.includes(task)) {
    violations.push({ field: 'task', reason: 'task_not_allowlisted' })
  }

  const inputKind = sanitizeDubParam(e.inputKind, 32)
  if (!inputKind) violations.push({ field: 'inputKind', reason: 'missing_inputKind' })

  if (e.weightsBundled !== false) {
    violations.push({ field: 'weightsBundled', reason: 'weights_must_not_be_bundled' })
  }

  return {
    valid: violations.length === 0,
    violations,
    entry: {
      name,
      license,
      task,
      inputKind,
      weightsBundled: e.weightsBundled === false ? false : Boolean(e.weightsBundled),
    },
  }
}

export function selectLipsyncFallback(chain = [], availability = {}, opts = {}) {
  const list = Array.isArray(chain) ? chain : []
  const avail = isPlainObject(availability) ? availability : {}
  const cfg = isPlainObject(opts) ? opts : {}
  const lipSyncToleranceMs =
    typeof cfg.lipSyncToleranceMs === 'number' &&
    Number.isFinite(cfg.lipSyncToleranceMs) &&
    cfg.lipSyncToleranceMs > 0
      ? Number(cfg.lipSyncToleranceMs)
      : DEFAULT_LIPSYNC_TOLERANCE_MS

  const hasOffset = typeof cfg.avOffsetMs === 'number' && Number.isFinite(cfg.avOffsetMs)
  const avOffsetMs = hasOffset ? Number(cfg.avOffsetMs) : null
  const avSyncOk = hasOffset ? Math.abs(avOffsetMs) <= lipSyncToleranceMs : null
  const avSyncStatus = !hasOffset
    ? 'not_evaluated'
    : avSyncOk
      ? 'in_sync'
      : 'out_of_sync'

  const skipped = []
  for (let i = 0; i < list.length; i += 1) {
    const v = validateLipsyncBackend(list[i])
    const name = v.entry.name || `backend-${i}`
    if (!v.valid) {
      skipped.push({
        name,
        reason: `invalid_backend:${v.violations.map((x) => x.reason).join(',')}`,
      })
      continue
    }
    const status = avail[name]
    const isAvailable =
      status === true || (isPlainObject(status) && status.available === true)
    if (!isAvailable) {
      skipped.push({ name, reason: 'backend_unavailable' })
      continue
    }
    const downgraded = i > 0
    return {
      status: downgraded ? 'downgraded' : 'primary',
      selected: v.entry,
      selectedIndex: i,
      downgraded,
      reason: downgraded
        ? `fallback_to_${name}_after_${skipped.map((s) => `${s.name}(${s.reason})`).join(';')}`
        : null,
      avOffsetMs,
      lipSyncToleranceMs,
      avSyncOk,
      avSyncStatus,
      skipped,
    }
  }

  return {
    status: 'unavailable',
    selected: null,
    selectedIndex: -1,
    downgraded: true,
    reason:
      skipped.length > 0
        ? `no_available_backend:${skipped.map((s) => `${s.name}(${s.reason})`).join(';')}`
        : 'empty_backend_chain',
    avOffsetMs,
    lipSyncToleranceMs,
    avSyncOk,
    avSyncStatus,
    skipped,
  }
}

export function buildShotCascadePlan(stages = [], opts = {}) {
  const list = Array.isArray(stages) && stages.length > 0 ? stages : DEFAULT_SHOT_CASCADE_STAGES
  const cfg = isPlainObject(opts) ? opts : {}
  const avail = isPlainObject(cfg.availability) ? cfg.availability : {}

  const activeStages = []
  const degradedStages = []

  for (let i = 0; i < list.length; i += 1) {
    const s = isPlainObject(list[i]) ? list[i] : {}
    const id = sanitizeDubParam(s.id || `stage-${i + 1}`, 32)
    const method = sanitizeDubParam(s.method, 48)
    const threshold =
      typeof s.threshold === 'number' && Number.isFinite(s.threshold) ? Number(s.threshold) : null
    const expectedRecall =
      typeof s.expectedRecall === 'number' && Number.isFinite(s.expectedRecall)
        ? Number(s.expectedRecall)
        : null

    const explicitAvail = Object.prototype.hasOwnProperty.call(avail, id)
      ? avail[id]
      : s.available
    const isAvailable = explicitAvail !== false

    const record = { id, method, threshold, expectedRecall, available: isAvailable }
    if (isAvailable) {
      activeStages.push(record)
    } else {
      degradedStages.push({
        ...record,
        reason: `stage_${id}_unavailable`,
      })
    }
  }

  const degraded = degradedStages.length > 0
  return {
    status: activeStages.length === 0 ? 'unavailable' : degraded ? 'degraded' : 'full_cascade',
    degraded,
    reason: degraded
      ? `cascade_degraded:${degradedStages.map((s) => s.reason).join(';')}`
      : null,
    activeStages,
    degradedStages,
  }
}

export function filterShotCuts(cuts = [], opts = {}) {
  const list = Array.isArray(cuts) ? cuts : []
  const cfg = isPlainObject(opts) ? opts : {}
  const minShotDurSec =
    typeof cfg.minShotDurSec === 'number' &&
    Number.isFinite(cfg.minShotDurSec) &&
    cfg.minShotDurSec >= 0
      ? Number(cfg.minShotDurSec)
      : DEFAULT_MIN_SHOT_DUR_SEC

  const sorted = list
    .filter((c) => isPlainObject(c) && typeof c.timeSec === 'number' && Number.isFinite(c.timeSec))
    .map((c) => ({
      timeSec: Number(c.timeSec),
      transition: sanitizeDubParam(c.transition || 'hard_cut', 24).toLowerCase(),
      confidence:
        typeof c.confidence === 'number' && Number.isFinite(c.confidence)
          ? Number(c.confidence)
          : null,
    }))
    .sort((a, b) => a.timeSec - b.timeSec)

  const accepted = []
  const dropped = []
  let lastTime = -Infinity

  for (const cut of sorted) {
    const isSoftTransition = SOFT_TRANSITION_TYPES.includes(cut.transition)
    const entry = {
      ...cut,
      isSoftTransition,
      transitionType: isSoftTransition ? cut.transition : 'hard_cut',
    }
    if (cut.timeSec - lastTime < minShotDurSec) {
      dropped.push({ ...entry, reason: 'below_min_shot_dur' })
      continue
    }
    accepted.push(entry)
    lastTime = cut.timeSec
  }

  return {
    minShotDurSec,
    acceptedCount: accepted.length,
    droppedCount: dropped.length,
    softTransitionCount: accepted.filter((c) => c.isSoftTransition).length,
    accepted,
    dropped,
  }
}

export const DEFAULT_LIPSYNC_BACKENDS = Object.freeze([
  {
    name: 'lipsync-primary-plan',
    license: 'Apache-2.0',
    task: 'lipsync',
    inputKind: 'video+audio',
    weightsBundled: false,
  },
  {
    name: 'avatar-backup-plan',
    license: 'MIT',
    task: 'avatar',
    inputKind: 'portrait+audio',
    weightsBundled: false,
  },
])

export const DEFAULT_SHOT_CASCADE_STAGES = Object.freeze([
  { id: 'coarse', method: 'histogram-diff', threshold: 0.35, expectedRecall: 0.96, available: true },
  { id: 'fine', method: 'optical-flow-embedding', threshold: 0.52, expectedRecall: 0.92, available: true },
  { id: 'review', method: 'human-confirm-list', threshold: null, expectedRecall: 0.99, available: true },
])

export const DEFAULT_DUB_SEGMENTS = Object.freeze([
  { id: 'D01', srcText: 'Hello world', tgtText: '你好世界', srcDurSec: 1.0, speakingRateCps: 4.0 },
  { id: 'D02', srcText: 'Welcome back', tgtText: '欢迎你回来继续体验这套工作流', srcDurSec: 1.2, speakingRateCps: 4.0 },
  { id: 'D03', srcText: 'Let us begin', tgtText: '现在开始演示', srcDurSec: 1.5, speakingRateCps: null },
])
