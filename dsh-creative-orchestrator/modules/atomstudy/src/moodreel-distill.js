/**
 * Moodreel-inspired Distillation & Compare/Diff Engine for dsh-atomstudy.
 *
 * Absorbs gnipbao/moodreel's core workflow into pure Node.js + FFmpeg:
 * 1. `measurePaletteFromVideo`: real pixel-level RGB24 quantization -> Hex palette + polarity
 * 2. `buildMoodreelLedgerAndStyle`: produces evidence-backed `LEDGER.md` (observed/derived/inferred)
 *    + `STYLE.md` separating reusable grammar from reference set-piece inventory
 * 3. `compareRemakeAgainstReference`: Moodreel `compare` + `diff` gate ranking worst windows,
 *    motion speed ratio, and cut-point frame delta
 *
 * @module dsh-atomstudy/moodreel-distill
 */

import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

function toHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()
}

export function quantizeRgbBuffer(buf, topN = 4) {
  if (!Buffer.isBuffer(buf) || buf.length < 3) {
    return { palette: [], polarity: 'unknown', lumaMean: null }
  }
  const buckets = new Map()
  let lumaSum = 0
  let count = 0
  for (let i = 0; i + 2 < buf.length; i += 3) {
    const r = buf[i], g = buf[i + 1], b = buf[i + 2]
    lumaSum += 0.2126 * r + 0.7152 * g + 0.0722 * b
    count++
    // Quantize to 24-step buckets (11 levels per channel)
    const qr = Math.round(r / 24) * 24
    const qg = Math.round(g / 24) * 24
    const qb = Math.round(b / 24) * 24
    const key = (qr << 16) | (qg << 8) | qb
    const cur = buckets.get(key)
    if (cur) {
      cur.count++
      cur.r += r; cur.g += g; cur.b += b
    } else {
      buckets.set(key, { count: 1, r, g, b })
    }
  }
  const sorted = [...buckets.values()].sort((a, b) => b.count - a.count)
  const palette = []
  for (const item of sorted) {
    const hex = toHex(item.r / item.count, item.g / item.count, item.b / item.count)
    if (!palette.includes(hex)) palette.push(hex)
    if (palette.length >= topN) break
  }
  const lumaMean = count ? Number((lumaSum / count).toFixed(1)) : null
  const polarity = lumaMean === null ? 'unknown' : (lumaMean < 110 ? 'dark' : 'light')
  return { palette, polarity, lumaMean }
}

export async function measurePaletteFromVideo({
  videoPath,
  ffmpegPath = 'ffmpeg',
  fpsSample = 1,
  maxFrames = 12,
} = {}) {
  const { stdout } = await execFileAsync(
    ffmpegPath,
    [
      '-v', 'error',
      '-i', String(videoPath),
      '-vf', `fps=${fpsSample},scale=32:18`,
      '-frames:v', String(maxFrames),
      '-f', 'rawvideo',
      '-pix_fmt', 'rgb24',
      'pipe:1',
    ],
    { encoding: 'buffer', maxBuffer: 4 * 1024 * 1024, timeout: 20000 }
  )
  return quantizeRgbBuffer(stdout, 4)
}

export function classifyPacingCadence(cutsPerSec) {
  const c = Number(cutsPerSec)
  if (!Number.isFinite(c) || c <= 0) return 'unknown'
  if (c >= 2.2) return 'hypercut-3to4fps'
  if (c >= 1.0) return 'fast-cut'
  if (c >= 0.4) return 'standard'
  return 'slow-ppt'
}

export function buildMoodreelLedgerAndStyle({
  styleCard = {},
  paletteData = null,
  styleName = 'Distilled AE Style',
  styleSlug = 'distilled-ae-style',
  setPieceInventory = [],
} = {}) {
  const card = styleCard && typeof styleCard === 'object' ? styleCard : {}
  const pace = card.pace || {}
  const motion = card.motion || {}
  const color = card.color || {}
  const cutsPerMin = Number(pace.cutsPerMin) || 0
  const cutsPerSec = Number((cutsPerMin / 60).toFixed(2))
  const avgShotSec = pace.avgShotSec ?? (cutsPerSec > 0 ? Number((1 / cutsPerSec).toFixed(2)) : null)
  const minShotSec = pace.minShotSec ?? null
  const cadenceClass = classifyPacingCadence(cutsPerSec)
  const paceStatus = cutsPerSec > 0 ? 'measured' : 'unmeasured'
  const palette = (paletteData?.palette?.length ? paletteData.palette : color.palette) || []
  const hasLuma = Number.isFinite(Number(color.lumaMean))
  const polarity = paletteData?.polarity || (hasLuma ? (Number(color.lumaMean) < 110 ? 'dark' : 'light') : 'unknown')

  const ledger = [
    { key: 'pace.cutsPerSec', value: cutsPerSec || null, basis: cutsPerMin ? 'derived' : 'unknown', source: 'ffmpeg-scene-cut-detection' },
    { key: 'pace.avgShotSec', value: avgShotSec, basis: avgShotSec ? 'observed' : 'unknown', source: 'ffmpeg-scene-cut-detection' },
    { key: 'pace.minShotSec', value: minShotSec, basis: minShotSec ? 'observed' : 'unknown', source: 'ffmpeg-scene-cut-detection' },
    { key: 'pace.cadenceClass', value: cadenceClass, basis: cutsPerSec ? 'derived' : 'unknown', source: 'moodreel-cadence-classifier' },
    { key: 'motion.motionMean', value: motion.motionMean ?? null, basis: motion.motionMean !== null && motion.motionMean !== undefined ? 'observed' : 'unknown', source: 'inter-frame-motion' },
    { key: 'motion.motionP95', value: motion.motionP95 ?? null, basis: motion.motionP95 !== null && motion.motionP95 !== undefined ? 'observed' : 'unknown', source: 'inter-frame-motion' },
    { key: 'color.palette', value: palette, basis: palette.length ? 'observed' : 'unknown', source: 'rgb24-pixel-quantization' },
    { key: 'color.polarity', value: polarity, basis: polarity !== 'unknown' ? 'derived' : 'unknown', source: 'luma-threshold' },
  ]

  const ledgerMd = [
    `# LEDGER — ${styleName} (\`${styleSlug}\`)`,
    '',
    '| Parameter | Value | Basis | Source |',
    '| :--- | :--- | :--- | :--- |',
    ...ledger.map(r => `| \`${r.key}\` | \`${JSON.stringify(r.value)}\` | ${r.basis} | ${r.source} |`),
  ].join('\n')

  const styleMd = [
    `# STYLE — ${styleName} (\`${styleSlug}\`)`,
    '',
    '## 1. Signature & Cadence',
    `- **Cadence Class**: \`${cadenceClass}\` (${cutsPerSec} cuts/sec, avg shot ${avgShotSec ?? '?'}s, min shot ${minShotSec ?? '?'}s)`,
    `- **Polarity & Palette Lock**: \`${polarity}\` — ${palette.length ? palette.join(', ') : 'unmeasured'}`,
    `- **Motion Energy**: mean \`${motion.motionMean ?? '?'}\`, P95 \`${motion.motionP95 ?? '?'}\`, ramp \`${motion.ramp || 'flat'}\``,
    '',
    '## 2. Reusable Grammar (Do)',
    '- Rotate heterogeneous engines across every micro-cut (Kinetic Type, 2x2 Split-Grid, Radial Speedlines, 3D/GLSL, Pop-Out Card).',
    '- Pair zoom with pan/tilt + residual drift; separate foreground pop-out cards with background DOF blur.',
    '- Keep audio spectrum bars strictly as secondary edge HUD (`<= 6%` height).',
    '',
    '## 3. Set-Piece Inventory (Content — Never Copy Verbatim)',
    ...(setPieceInventory.length
      ? setPieceInventory.map(x => `- ${x}`)
      : ['- Reference characters, logos, footage, and verbatim titles belong to the reference, not the style grammar.']),
  ].join('\n')

  return {
    ok: true,
    styleSlug,
    cadenceClass,
      paceStatus,
    cutsPerSec,
    palette,
    polarity,
    ledger,
    ledgerMd,
    styleMd,
  }
}


export function buildReferenceProfile({
  cuts = [],
  shots = [],
  durationSec = null,
  motion = {},
  color = {},
  pace = {},
  fps = 30,
} = {}) {
  const safeCuts = Array.isArray(cuts) ? cuts.map(Number).filter(Number.isFinite) : []
  const safeShots = Array.isArray(shots) && shots.length > 0
    ? shots.map((s, idx) => {
        const startSec = Number.isFinite(Number(s?.startSec)) ? Number(s.startSec) : (idx === 0 ? 0 : (safeCuts[idx - 1] ?? 0))
        const endSec = Number.isFinite(Number(s?.endSec)) ? Number(s.endSec) : (safeCuts[idx] ?? durationSec ?? startSec)
        const dur = Math.max(0, Number((endSec - startSec).toFixed(3)))
        const hasLuma = Number.isFinite(Number(s?.lumaMean))
        const hasSat = Number.isFinite(Number(s?.satMean))
        const hasMotion = Number.isFinite(Number(s?.motionMean))
        return {
          shotIndex: idx,
          startSec,
          endSec,
          durationSec: dur,
          lumaMean: hasLuma ? Number(s.lumaMean) : 'unknown',
          satMean: hasSat ? Number(s.satMean) : 'unknown',
          paletteDelta: Number.isFinite(Number(s?.paletteDelta)) ? Number(s.paletteDelta) : 'unknown',
          motionMean: hasMotion ? Number(s.motionMean) : 'unknown',
          motionP95: Number.isFinite(Number(s?.motionP95)) ? Number(s.motionP95) : 'unknown',
          easingBezier: Array.isArray(s?.easingBezier) && s.easingBezier.length === 4 ? s.easingBezier.map(Number) : 'unknown',
          blur: typeof s?.blur === 'boolean' ? s.blur : (Number.isFinite(Number(s?.blur)) ? Number(s.blur) : 'unknown'),
          strobe: typeof s?.strobe === 'boolean' ? s.strobe : 'unknown',
        }
      })
    : safeCuts.map((c, idx) => {
        const startSec = idx === 0 ? 0 : safeCuts[idx - 1]
        return {
          shotIndex: idx,
          startSec,
          endSec: c,
          durationSec: Math.max(0, Number((c - startSec).toFixed(3))),
          lumaMean: Number.isFinite(Number(color?.lumaMean)) ? Number(color.lumaMean) : 'unknown',
          satMean: Number.isFinite(Number(color?.satMean)) ? Number(color.satMean) : 'unknown',
          paletteDelta: 'unknown',
          motionMean: Number.isFinite(Number(motion?.motionMean)) ? Number(motion.motionMean) : 'unknown',
          motionP95: Number.isFinite(Number(motion?.motionP95)) ? Number(motion.motionP95) : 'unknown',
          easingBezier: 'unknown',
          blur: 'unknown',
          strobe: 'unknown',
        }
      })
  return {
    schemaVersion: '1.0',
    fps,
    durationSec: Number.isFinite(Number(durationSec)) ? Number(durationSec) : null,
    cuts: safeCuts,
    shots: safeShots,
    pace: {
      cutsPerMin: Number.isFinite(Number(pace?.cutsPerMin)) ? Number(pace.cutsPerMin) : null,
      avgShotSec: Number.isFinite(Number(pace?.avgShotSec)) ? Number(pace.avgShotSec) : null,
    },
    motion: {
      motionMean: Number.isFinite(Number(motion?.motionMean)) ? Number(motion.motionMean) : null,
      motionP95: Number.isFinite(Number(motion?.motionP95)) ? Number(motion.motionP95) : null,
    },
    color: {
      lumaMean: Number.isFinite(Number(color?.lumaMean)) ? Number(color.lumaMean) : null,
      satMean: Number.isFinite(Number(color?.satMean)) ? Number(color.satMean) : null,
      polarity: Number.isFinite(Number(color?.lumaMean)) ? (Number(color.lumaMean) < 110 ? 'dark' : 'light') : 'unknown',
    },
  }
}

export function compareRemakeAgainstReference({
  reference = {},
  remake = {},
  fps = 30,
} = {}) {
  const refMotion = Number(reference?.motion?.motionMean)
  const remMotion = Number(remake?.motion?.motionMean)
  const motionSpeedRatio = Number.isFinite(refMotion) && refMotion > 0 && Number.isFinite(remMotion)
    ? Number((remMotion / refMotion).toFixed(2))
    : null

  const refCuts = Array.isArray(reference?.cuts) ? reference.cuts : []
  const remCuts = Array.isArray(remake?.cuts) ? remake.cuts : []
  const cutDiffs = []
  const maxLen = Math.max(refCuts.length, remCuts.length)
  for (let i = 0; i < maxLen; i++) {
    const hasRef = i < refCuts.length
    const hasRem = i < remCuts.length
    const rSec = hasRef ? Number(refCuts[i]) : null
    const mSec = hasRem ? Number(remCuts[i]) : null
    const dtSec = (hasRef && hasRem) ? mSec - rSec : null
    cutDiffs.push({
      cutIndex: i + 1,
      refSec: rSec,
      remakeSec: mSec,
      deltaSec: dtSec !== null ? Number(dtSec.toFixed(3)) : null,
      deltaFrames: dtSec !== null ? Math.round(dtSec * fps) : null,
      missing: !hasRem ? 'remake' : (!hasRef ? 'reference' : null),
    })
  }
  const worstCuts = [...cutDiffs]
    .filter(c => c.deltaFrames !== null)
    .sort((a, b) => Math.abs(b.deltaFrames) - Math.abs(a.deltaFrames))
    .slice(0, 5)

  const refCps = Number(reference?.pace?.cutsPerMin || 0) / 60
  const remCps = Number(remake?.pace?.cutsPerMin || 0) / 60
  const paceRatio = refCps > 0 && remCps > 0 ? Number((remCps / refCps).toFixed(2)) : null

  const refShots = Array.isArray(reference?.shots) ? reference.shots : []
  const remShots = Array.isArray(remake?.shots) ? remake.shots : []
  const shotCount = Math.max(refShots.length, remShots.length)
  const shotDeltas = []
  const remediation = []

  for (let i = 0; i < shotCount; i++) {
    const rs = refShots[i] || {}
    const ms = remShots[i] || {}
    const cutDeltaFrames = cutDiffs[i]?.deltaFrames ?? null
    const durDelta = Number.isFinite(Number(rs.durationSec)) && Number.isFinite(Number(ms.durationSec))
      ? Number((Number(ms.durationSec) - Number(rs.durationSec)).toFixed(3))
      : null
    const lumaDelta = Number.isFinite(Number(rs.lumaMean)) && Number.isFinite(Number(ms.lumaMean))
      ? Number((Number(ms.lumaMean) - Number(rs.lumaMean)).toFixed(2))
      : null
    const satDelta = Number.isFinite(Number(rs.satMean)) && Number.isFinite(Number(ms.satMean))
      ? Number((Number(ms.satMean) - Number(rs.satMean)).toFixed(2))
      : null
    const sMotionRatio = Number.isFinite(Number(rs.motionMean)) && Number(rs.motionMean) > 0 && Number.isFinite(Number(ms.motionMean))
      ? Number((Number(ms.motionMean) / Number(rs.motionMean)).toFixed(2))
      : null

    let score = 1.0
    if (cutDeltaFrames !== null && Math.abs(cutDeltaFrames) > 4) score -= 0.25
    if (sMotionRatio !== null && (sMotionRatio < 0.75 || sMotionRatio > 1.33)) score -= 0.25
    if (lumaDelta !== null && Math.abs(lumaDelta) > 20) score -= 0.2
    if (satDelta !== null && Math.abs(satDelta) > 20) score -= 0.15
    score = Math.max(0, Number(score.toFixed(2)))

    shotDeltas.push({
      shotIndex: i,
      cutDeltaFrames,
      durationDelta: durDelta,
      lumaDelta,
      satDelta,
      motionRatio: sMotionRatio,
      paceRatio,
      score,
    })

    if (lumaDelta !== null && Math.abs(lumaDelta) > 15) {
      remediation.push({
        shotIndex: i,
        param: 'brightness',
        current: Number(ms.lumaMean),
        target: Number(rs.lumaMean),
        tool: 'color-grade',
        clamp: [-0.35, 0.35],
      })
    }
    if (satDelta !== null && Math.abs(satDelta) > 15) {
      remediation.push({
        shotIndex: i,
        param: 'saturation',
        current: Number(ms.satMean),
        target: Number(rs.satMean),
        tool: 'color-grade',
        clamp: [0.6, 1.5],
      })
    }
    if (sMotionRatio !== null && (sMotionRatio < 0.75 || sMotionRatio > 1.33)) {
      remediation.push({
        shotIndex: i,
        param: 'easing',
        current: sMotionRatio,
        target: 1.0,
        tool: 'keyframe-curves',
        clamp: [0.75, 1.33],
      })
    }
    if (cutDeltaFrames !== null && Math.abs(cutDeltaFrames) > 4) {
      remediation.push({
        shotIndex: i,
        param: 'durationSec',
        current: Number(ms.durationSec ?? 0),
        target: Number(rs.durationSec ?? 0),
        tool: 'sequence-composer',
        clamp: [0.2, 8.0],
      })
    }
  }

  const issues = []
  if (motionSpeedRatio !== null && (motionSpeedRatio < 0.75 || motionSpeedRatio > 1.33)) {
    issues.push(`Motion ratio out of [0.75, 1.33] (${motionSpeedRatio}x of reference); adjust easing curve or cut density.`)
  }
  if (paceRatio !== null && (paceRatio < 0.7 || paceRatio > 1.43)) {
    issues.push(`Pacing ratio out of [0.7, 1.43] (${paceRatio}x cuts/sec); adjust shot durations.`)
  }
  if (refCuts.length !== remCuts.length) {
    issues.push(`Cut count mismatch: reference=${refCuts.length}, remake=${remCuts.length}.`)
  }
  if (worstCuts.some(c => Math.abs(c.deltaFrames) > 4)) {
    issues.push(`Cut alignment drift exceeds 4 frames (worst delta: ${worstCuts[0].deltaFrames} frames at cut #${worstCuts[0].cutIndex}).`)
  }

  const comparable = refCuts.length > 0 && remCuts.length > 0 && (Number.isFinite(motionSpeedRatio) || Number.isFinite(paceRatio))
  return {
    ok: true,
    status: comparable ? 'compared' : 'incomplete',
    comparable,
    ...(comparable ? {} : { reason: refCuts.length === 0 && remCuts.length === 0 ? 'both-videos-have-no-measured-cuts' : refCuts.length === 0 ? 'left-video-has-no-measured-cuts' : remCuts.length === 0 ? 'right-video-has-no-measured-cuts' : 'no-comparable-metrics' }),
    motionSpeedRatio,
    paceRatio,
    refCutCount: refCuts.length,
    remakeCutCount: remCuts.length,
    cutDiffs,
    shotDeltas,
    remediation,
    worstCuts,
    passed: comparable && issues.length === 0,
    issues,
  }
}
