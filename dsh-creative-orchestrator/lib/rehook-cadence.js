/**
 * Third-party Reference Notice
 * - Referenced mechanisms: format x duration tiered three-layer rehook cadence (visual /
 *   miniRehook / majorRehook; static image >20s dead segment), open-loop ledger (zero-loop bare
 *   segments, overdue >2 beats, post-payoff bare segment, mid-section 1-2 loops / >3 pileup),
 *   mainRehookRatio (~0.4) & bestMomentRatio (~0.66) position reporting with sponsor order check,
 *   own-channel retentionDipClusters calibration (ignore first 20s, reset 10-15s before cluster),
 *   dip shape classification (slow_bleed vs step), and beat information density / dead-air checks.
 * - Source tiers:
 *   - C / prior: Format-dependent pacing bands and vendor multipliers (prior sorting only; NEVER
 *     gated and NO retention promises or "retention passed" claims without own data).
 * - Bridges: v3.0.119 lib/hook-timing.js (opening 1-question check) & v3.0.120 lib/title-card-timing.js.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function round3(n) {
  return Math.round(n * 1000) / 1000
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function median(values) {
  if (values.length === 0) return null
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 === 1 ? round2(s[mid]) : round2((s[mid - 1] + s[mid]) / 2)
}

export function sanitizeRehookCadenceParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function resolveIntent(obj) {
  return sanitizeRehookCadenceParam(obj?.declaredIntent ?? obj?.intent ?? '', 120) || ''
}

export const REHOOK_CADENCE_PRIORS = Object.freeze({
  staticImageDeadSec: 20,
  deadAirWarnSec: 0.5,
  deadAirSoftSec: 0.3,
  mainRehookRatioTarget: 0.4,
  bestMomentRatioTarget: 0.66,
  bestMomentEndBufferSec: 30,
  profiles: Object.freeze({
    short_video: Object.freeze({
      key: 'short_video',
      visual: Object.freeze({ min: 2, max: 3 }),
      miniRehook: Object.freeze({ min: 15, max: 25 }),
      majorRehook: Object.freeze({ min: 15, max: 20 }),
      beatSec: 20,
    }),
    talking_head: Object.freeze({
      key: 'talking_head',
      visual: Object.freeze({ min: 3, max: 5 }),
      miniRehook: Object.freeze({ min: 15, max: 25 }),
      majorRehook: Object.freeze({ min: 45, max: 90 }),
      beatSec: 25,
    }),
    long_talking_head: Object.freeze({
      key: 'long_talking_head',
      visual: Object.freeze({ min: 3, max: 5 }),
      miniRehook: Object.freeze({ min: 20, max: 40 }),
      majorRehook: Object.freeze({ min: 90, max: 120 }),
      teaseGap: Object.freeze({ min: 120, max: 180 }),
      beatSec: 105,
    }),
    long_faceless: Object.freeze({
      key: 'long_faceless',
      visual: Object.freeze({ min: 4, max: 7 }),
      miniRehook: Object.freeze({ min: 60, max: 90 }),
      majorRehook: Object.freeze({ min: 90, max: 120 }),
      teaseGap: Object.freeze({ min: 120, max: 180 }),
      beatSec: 110,
    }),
  }),
})

function resolveCadenceProfile(format, durationSec) {
  const fmt = sanitizeRehookCadenceParam(format ?? '', 32).toLowerCase()
  if (REHOOK_CADENCE_PRIORS.profiles[fmt]) return REHOOK_CADENCE_PRIORS.profiles[fmt]
  const dur = toFiniteNumber(durationSec) ?? 0
  if (fmt.includes('faceless') && dur >= 180) return REHOOK_CADENCE_PRIORS.profiles.long_faceless
  if (dur >= 180) return REHOOK_CADENCE_PRIORS.profiles.long_talking_head
  if (fmt.includes('talk')) return REHOOK_CADENCE_PRIORS.profiles.talking_head
  return REHOOK_CADENCE_PRIORS.profiles.short_video
}

function summarizeIntervals(arr, band, layerName) {
  const vals = Array.isArray(arr) ? arr.map(toFiniteNumber).filter((v) => v !== null && v >= 0) : []
  if (vals.length === 0) {
    return { count: 0, min: null, max: null, median: null, outOfBandSegments: [] }
  }
  const outOfBandSegments = []
  for (let i = 0; i < vals.length; i++) {
    if (vals[i] < band.min || vals[i] > band.max) {
      outOfBandSegments.push({ layer: layerName, index: i, intervalSec: vals[i], band })
    }
  }
  return {
    count: vals.length,
    min: round2(Math.min(...vals)),
    max: round2(Math.max(...vals)),
    median: median(vals),
    outOfBandSegments,
  }
}

export function evaluateThreeLayerCadence(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const profile = resolveCadenceProfile(input.format, input.durationSec)
  const visual = summarizeIntervals(input.visualIntervalsSec, profile.visual, 'visual')
  const mini = summarizeIntervals(input.miniRehookIntervalsSec, profile.miniRehook, 'miniRehook')
  const major = summarizeIntervals(input.majorRehookIntervalsSec, profile.majorRehook, 'majorRehook')
  const maxStaticSec = toFiniteNumber(input.maxStaticImageSec)

  const outOfBandSegments = [
    ...visual.outOfBandSegments,
    ...mini.outOfBandSegments,
    ...major.outOfBandSegments,
  ]
  const warnings = []
  if (maxStaticSec !== null && maxStaticSec > REHOOK_CADENCE_PRIORS.staticImageDeadSec) {
    warnings.push({
      type: 'static_image_dead_segment',
      maxStaticImageSec: maxStaticSec,
      message: `静图持续 ${maxStaticSec}s 超过 20s，判为死段`,
    })
  }
  if (outOfBandSegments.length > 0) {
    warnings.push({
      type: 'layer_interval_out_of_band',
      count: outOfBandSegments.length,
    })
  }

  const hasAny = visual.count > 0 || mini.count > 0 || major.count > 0 || maxStaticSec !== null
  if (!hasAny) {
    return {
      status: 'not_evaluated',
      reason: 'missing_interval_inputs',
      profileKey: profile.key,
      layers: { visual, miniRehook: mini, majorRehook: major },
      outOfBandSegments: [],
      warnings: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    sourceTier: 'prior',
    evidenceLevel: 'C',
    profileKey: profile.key,
    profile,
    layers: { visual, miniRehook: mini, majorRehook: major },
    outOfBandSegments,
    maxStaticImageSec: maxStaticSec,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateLoopLedger(loopLedger = [], opts = {}) {
  const list = Array.isArray(loopLedger) ? loopLedger.filter(isPlainObject) : []
  const intent = resolveIntent(opts)
  const durationSec = toFiniteNumber(opts?.durationSec) ?? 0
  const profile = resolveCadenceProfile(opts?.format, durationSec)
  const beatSec = toFiniteNumber(opts?.beatSec) ?? profile.beatSec
  const maxBareGapSec = profile.miniRehook.max

  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_loop_ledger',
      warnings: [],
      openingCheckLink: 'v3.0.119:lib/hook-timing.js',
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const normalized = list
    .map((item, idx) => ({
      index: idx,
      openAt: toFiniteNumber(item.openAt) ?? 0,
      payoffAt: toFiniteNumber(item.payoffAt),
      promise: sanitizeRehookCadenceParam(item.promise ?? '', 120),
      type: ['question', 'tease', 'stakes'].includes(String(item.type)) ? String(item.type) : 'question',
    }))
    .sort((a, b) => a.openAt - b.openAt)

  const warnings = []
  let maxConcurrentOpen = 0

  for (let i = 0; i < normalized.length; i++) {
    const loop = normalized[i]
    const spanEnd = loop.payoffAt !== null ? loop.payoffAt : durationSec > 0 ? durationSec : loop.openAt
    if (spanEnd - loop.openAt > beatSec * 2) {
      warnings.push({
        type: 'overdue_unpaid_loop',
        index: loop.index,
        openAt: loop.openAt,
        payoffAt: loop.payoffAt,
        limitSec: round2(beatSec * 2),
      })
    }

    // Check concurrent open loops at loop.openAt
    const concurrent = normalized.filter(
      (other) =>
        other.openAt <= loop.openAt &&
        (other.payoffAt === null || other.payoffAt > loop.openAt)
    ).length
    if (concurrent > maxConcurrentOpen) maxConcurrentOpen = concurrent

    // Post-payoff bare segment check
    if (loop.payoffAt !== null) {
      const stillOpenAtPayoff = normalized.some(
        (other) =>
          other !== loop &&
          other.openAt <= loop.payoffAt &&
          (other.payoffAt === null || other.payoffAt > loop.payoffAt)
      )
      const nextOpen = normalized.find((other) => other.openAt > loop.payoffAt)
      if (!stillOpenAtPayoff) {
        const bareEnd = nextOpen ? nextOpen.openAt : durationSec > 0 ? durationSec : loop.payoffAt
        if (bareEnd - loop.payoffAt > maxBareGapSec) {
          warnings.push({
            type: 'post_payoff_bare_segment',
            afterLoopIndex: loop.index,
            gapStartSec: loop.payoffAt,
            gapEndSec: bareEnd,
            gapSec: round2(bareEnd - loop.payoffAt),
          })
        }
      }
    }
  }

  if (maxConcurrentOpen > 3) {
    warnings.push({
      type: 'loop_pileup_over_3',
      maxConcurrentOpen,
      message: `同时开启未兑现环数达 ${maxConcurrentOpen} 个（建议中段维持 1–2 个，<=3）`,
    })
  }

  // Zero-loop bare segment from t=0 to first openAt
  if (normalized[0].openAt > maxBareGapSec) {
    warnings.push({
      type: 'zero_loop_bare_segment',
      gapStartSec: 0,
      gapEndSec: normalized[0].openAt,
      gapSec: round2(normalized[0].openAt),
    })
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    loopCount: normalized.length,
    maxConcurrentOpen,
    openingCheckLink: 'v3.0.119:lib/hook-timing.js',
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateRehookPositions(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const durationSec = toFiniteNumber(input.durationSec)
  const mainRehookAtSec = toFiniteNumber(input.mainRehookAtSec)
  const bestMomentAtSec = toFiniteNumber(input.bestMomentAtSec)
  const sponsorAtSec = toFiniteNumber(input.sponsorAtSec)

  if (durationSec === null || durationSec <= 0 || (mainRehookAtSec === null && bestMomentAtSec === null)) {
    return {
      status: 'not_evaluated',
      reason: 'missing_position_inputs',
      mainRehookRatio: null,
      bestMomentRatio: null,
      warnings: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const warnings = []
  const mainRehookRatio = mainRehookAtSec !== null ? round3(mainRehookAtSec / durationSec) : null
  const bestMomentRatio = bestMomentAtSec !== null ? round3(bestMomentAtSec / durationSec) : null

  if (sponsorAtSec !== null && mainRehookAtSec !== null && sponsorAtSec < mainRehookAtSec) {
    warnings.push({
      type: 'sponsor_before_rehook_order_warning',
      sponsorAtSec,
      mainRehookAtSec,
      message: '赞助段位于主再钩子之前，建议将赞助放在再钩子之后',
    })
  }
  if (bestMomentAtSec !== null && durationSec - bestMomentAtSec < REHOOK_CADENCE_PRIORS.bestMomentEndBufferSec) {
    warnings.push({
      type: 'best_moment_in_last_30s',
      bestMomentAtSec,
      durationSec,
      message: '压轴最佳时刻落在最后 30s 内，建议前移至约 0.66 位置',
    })
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    mainRehookRatio,
    mainRehookTarget: REHOOK_CADENCE_PRIORS.mainRehookRatioTarget,
    bestMomentRatio,
    bestMomentTarget: REHOOK_CADENCE_PRIORS.bestMomentRatioTarget,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function classifyDipShape(dip = {}) {
  const slope = toFiniteNumber(dip?.dropRatePerSec) ?? 0
  const isStep = dip?.shape === 'step' || Math.abs(slope) >= 0.05
  return {
    shape: isStep ? 'step' : 'slow_bleed',
    tightenBeatRecommended: !isStep,
    note: isStep
      ? '阶梯式骤降（step），不误诊为需加密节拍'
      : '缓降流失（slow_bleed），可考虑在前置 10–15s 补强再钩子',
  }
}

export function calibrateWithDipClusters(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const clusters = Array.isArray(input.retentionDipClusters)
    ? input.retentionDipClusters.filter(isPlainObject)
    : []

  // Ignore first 20s per specification
  const eligible = clusters
    .map((c) => ({
      startSec: toFiniteNumber(c.startSec),
      dropRatePerSec: toFiniteNumber(c.dropRatePerSec) ?? 0,
      shape: c.shape,
      sampleVideos: toFiniteNumber(c.sampleVideos),
    }))
    .filter((c) => c.startSec !== null && c.startSec > 20)

  if (eligible.length === 0) {
    return {
      status: 'not_evaluated',
      calibrationSource: 'prior',
      retentionPassedClaimed: false,
      note: '无自有凹口簇数据，仅报告结构先验，绝不报“留存合格”',
      clusters: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const annotated = eligible.map((c) => {
    const cls = classifyDipShape(c)
    return {
      startSec: c.startSec,
      recommendedResetWindowSec: {
        start: round2(Math.max(0, c.startSec - 15)),
        end: round2(Math.max(0, c.startSec - 10)),
      },
      ...cls,
    }
  })

  return {
    status: 'calibrated',
    calibrationSource: 'own_cluster',
    retentionPassedClaimed: false,
    ignoredFirstSec: 20,
    clusters: annotated,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateInfoDensityAndDeadAir(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const beats = Array.isArray(input.beats) ? input.beats.filter(isPlainObject) : []
  const deadAirs = Array.isArray(input.deadAirs) ? input.deadAirs.filter(isPlainObject) : []

  if (beats.length === 0 && deadAirs.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'missing_beats_and_dead_air',
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const warnings = []
  let consecutiveZero = 0
  for (let i = 0; i < beats.length; i++) {
    const n = toFiniteNumber(beats[i].newInfoCount) ?? 0
    if (n === 0) {
      consecutiveZero += 1
      if (consecutiveZero >= 2) {
        warnings.push({
          type: 'consecutive_zero_info_beats',
          beatIndex: i,
          message: `连续 ${consecutiveZero} 个 beat 零新信息点`,
        })
      }
    } else {
      consecutiveZero = 0
    }
  }

  for (let j = 0; j < deadAirs.length; j++) {
    const d = deadAirs[j]
    const dur = toFiniteNumber(d.durationSec) ?? 0
    const dramatic = d.dramatic === true || Boolean(resolveIntent(d))
    if (!dramatic && dur > REHOOK_CADENCE_PRIORS.deadAirWarnSec) {
      warnings.push({
        type: 'dead_air_over_threshold',
        index: j,
        durationSec: dur,
        message: `非戏剧性死寂停顿 ${dur}s 超过 0.5s`,
      })
    }
  }

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    beatCount: beats.length,
    deadAirCount: deadAirs.length,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateRehookCadence(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const cadence = evaluateThreeLayerCadence(input)
  const loopLedger = evaluateLoopLedger(input.loopLedger, input)
  const positions = evaluateRehookPositions(input)
  const calibration = calibrateWithDipClusters(input)
  const density = evaluateInfoDensityAndDeadAir(input)

  const allNotEval =
    cadence.status === 'not_evaluated' &&
    loopLedger.status === 'not_evaluated' &&
    positions.status === 'not_evaluated' &&
    calibration.status === 'not_evaluated' &&
    density.status === 'not_evaluated'

  return {
    status: allNotEval ? 'not_evaluated' : 'evaluated',
    cadence,
    loopLedger,
    positions,
    calibration,
    density,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildRehookCadenceSnapshot(spec = {}) {
  return {
    version: '3.0.121',
    module: 'rehook-cadence',
    bridges: ['v3.0.119:lib/hook-timing.js', 'v3.0.120:lib/title-card-timing.js'],
    advisoryOnly: true,
    hardBlock: false,
    priors: REHOOK_CADENCE_PRIORS,
    evaluation: evaluateRehookCadence(spec),
  }
}
