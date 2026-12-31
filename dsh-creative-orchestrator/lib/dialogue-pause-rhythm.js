/**
 * Third-party Reference Notice
 * - Referenced mechanisms: dialogue inter-turn pause classification (<80ms too_tight, 80-160ms
 *   natural_breath, 160-1000ms beat_pause, 1000-3000ms emotional_pause requiring intent,
 *   >3000ms suspected_dead_air with intent exemption), gap distribution stats (median/p90/
 *   tooTightRatio), and middle-region pause compression suggestions (>=80ms floor, preserve
 *   edges, keep leading breath with next line).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function round4(n) {
  return Math.round(n * 10000) / 10000
}

function quantile(sorted, q) {
  if (sorted.length === 0) return null
  if (sorted.length === 1) return sorted[0]
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  if (lo === hi) return sorted[lo]
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function sanitizeDialoguePauseParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function classifyGap(gapMs, intent) {
  const hasIntent = Boolean(sanitizeDialoguePauseParam(intent ?? '', 64))
  if (gapMs < 80) {
    return { tier: 'too_tight', exempted: false, needsIntent: false, severity: 'warn' }
  }
  if (gapMs <= 160) {
    return { tier: 'natural_breath', exempted: false, needsIntent: false, severity: 'pass' }
  }
  if (gapMs <= 1000) {
    return { tier: 'beat_pause', exempted: false, needsIntent: false, severity: 'pass' }
  }
  if (gapMs <= 3000) {
    return {
      tier: 'emotional_pause',
      exempted: hasIntent,
      needsIntent: !hasIntent,
      severity: hasIntent ? 'info' : 'notice',
    }
  }
  return {
    tier: 'suspected_dead_air',
    exempted: hasIntent,
    needsIntent: !hasIntent,
    severity: hasIntent ? 'info' : 'warn',
  }
}

export function evaluateDialoguePauses(pauses, opts = {}) {
  const list = Array.isArray(pauses) ? pauses : []
  const valid = []

  for (let i = 0; i < list.length; i += 1) {
    const item = list[i]
    let gapMs = null
    let intent = ''
    let id = `pause-${i + 1}`

    if (typeof item === 'number') {
      gapMs = item
    } else if (isPlainObject(item)) {
      gapMs = Number(item.gapMs)
      intent = item.intent ?? ''
      if (item.id !== undefined) id = sanitizeDialoguePauseParam(item.id, 48) || id
    }

    if (Number.isFinite(gapMs) && gapMs >= 0) {
      valid.push({ id, gapMs: round2(gapMs), intent: sanitizeDialoguePauseParam(intent, 64) })
    }
  }

  if (valid.length === 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      count: 0,
      medianGapMs: null,
      p90GapMs: null,
      tooTightRatio: null,
      counts: {
        too_tight: 0,
        natural_breath: 0,
        beat_pause: 0,
        emotional_pause: 0,
        suspected_dead_air: 0,
      },
      items: [],
      violations: [
        {
          code: 'missing_pause_measurements',
          severity: 'info',
          message: '缺少有效的轮次间气口测量数据（gapMs）。',
        },
      ],
    }
  }

  const counts = {
    too_tight: 0,
    natural_breath: 0,
    beat_pause: 0,
    emotional_pause: 0,
    suspected_dead_air: 0,
  }
  const items = []
  const violations = []

  for (const row of valid) {
    const res = classifyGap(row.gapMs, row.intent)
    counts[res.tier] += 1
    items.push({
      id: row.id,
      gapMs: row.gapMs,
      tier: res.tier,
      intent: row.intent || null,
      exempted: res.exempted,
      needsIntent: res.needsIntent,
      severity: res.severity,
    })

    if (res.tier === 'too_tight') {
      violations.push({
        id: row.id,
        code: 'pause_too_tight',
        severity: 'warn',
        message: `${row.id} 气口 ${row.gapMs}ms 过紧（< 80ms）。`,
      })
    } else if (res.tier === 'emotional_pause' && res.needsIntent) {
      violations.push({
        id: row.id,
        code: 'emotional_pause_missing_intent',
        severity: 'notice',
        message: `${row.id} 情绪停顿 ${row.gapMs}ms（1–3s）未声明 intent。`,
      })
    } else if (res.tier === 'suspected_dead_air' && !res.exempted) {
      violations.push({
        id: row.id,
        code: 'suspected_dead_air',
        severity: 'warn',
        message: `${row.id} 停顿 ${row.gapMs}ms（> 3s）无 intent 声明，疑似死寂。`,
      })
    }
  }

  const sortedGaps = valid.map((v) => v.gapMs).sort((a, b) => a - b)
  const medianGapMs = round2(quantile(sortedGaps, 0.5))
  const p90GapMs = round2(quantile(sortedGaps, 0.9))
  const tooTightRatio = round4(counts.too_tight / valid.length)

  const hasWarn = violations.some((v) => v.severity === 'warn')
  const hasNotice = violations.some((v) => v.severity === 'notice')
  const status = hasWarn ? 'warn' : hasNotice ? 'notice' : 'pass'

  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    count: valid.length,
    medianGapMs,
    p90GapMs,
    tooTightRatio,
    counts,
    items,
    violations,
  }
}

export function suggestPauseCompression(pauseSpec = {}, opts = {}) {
  const s = isPlainObject(pauseSpec) ? pauseSpec : {}
  const cfg = isPlainObject(opts) ? opts : {}

  const minGapMs = Number.isFinite(Number(cfg.minGapMs)) && Number(cfg.minGapMs) >= 80
    ? Number(cfg.minGapMs)
    : 80
  const targetGapMsRaw = Number(s.targetGapMs ?? cfg.targetGapMs ?? 333)
  const gapMs = Number(s.gapMs)
  const leadingBreathMs = Number.isFinite(Number(s.leadingBreathMs)) && Number(s.leadingBreathMs) > 0
    ? Number(s.leadingBreathMs)
    : 0
  const trailingEdgeMs = Number.isFinite(Number(s.trailingEdgeMs)) && Number(s.trailingEdgeMs) > 0
    ? Number(s.trailingEdgeMs)
    : 40

  if (!Number.isFinite(gapMs) || gapMs < 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      trimRegion: 'middle',
      preserveEdges: true,
      keepLeadingBreathWithNextLine: true,
      minGapMs,
      leadingBreathMs,
      trimmableMs: null,
      suggestedTrimMs: null,
      resultingGapMs: null,
      message: '缺少有效 gapMs，无法计算停顿压缩建议。',
    }
  }

  const clampedTarget = Math.max(minGapMs, Number.isFinite(targetGapMsRaw) ? targetGapMsRaw : 333)
  const protectedMs = Math.max(minGapMs, leadingBreathMs + trailingEdgeMs)
  const trimmableMs = round2(Math.max(0, gapMs - protectedMs))
  const desiredTrimMs = Math.max(0, gapMs - clampedTarget)
  const suggestedTrimMs = round2(Math.min(trimmableMs, desiredTrimMs))
  const resultingGapMs = round2(Math.max(minGapMs, gapMs - suggestedTrimMs))

  return {
    status: suggestedTrimMs > 0 ? 'compress_suggested' : 'no_trim_needed',
    advisoryOnly: true,
    hardBlock: false,
    trimRegion: 'middle',
    preserveEdges: true,
    keepLeadingBreathWithNextLine: true,
    minGapMs,
    originalGapMs: round2(gapMs),
    targetGapMs: round2(clampedTarget),
    leadingBreathMs: round2(leadingBreathMs),
    protectedMs: round2(protectedMs),
    trimmableMs,
    suggestedTrimMs,
    resultingGapMs,
    message: suggestedTrimMs > 0
      ? `建议从停顿中段压缩 ${suggestedTrimMs}ms，保留两端呼吸与句前吸气 ${round2(leadingBreathMs)}ms，压缩后 ${resultingGapMs}ms（>= ${minGapMs}ms）。`
      : `当前停顿 ${round2(gapMs)}ms 无需压缩（已保留句前吸气与下限 ${minGapMs}ms）。`,
  }
}

export function buildDialoguePauseRhythmSnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  return {
    version: '3.0.113',
    generatedAt: '2026-12-29',
    networkUsed: false,
    pauseEvaluation: evaluateDialoguePauses(cfg.pauses, cfg.evalOpts),
    compressionSuggestion: suggestPauseCompression(cfg.compressionSpec, cfg.compressionOpts),
  }
}
