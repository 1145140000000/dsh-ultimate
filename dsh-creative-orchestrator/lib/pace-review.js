/**
 * Third-party Reference Notice
 * - Project: Cinetic (`Leonxlnx/cinetic`)
 * - Author: Leonxlnx
 * - License: MIT
 * - Referenced mechanism: Quantitative `pace review` / `pace.json` analysis reporting quietest window, busiest window, cut density, and dead stretches
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no code/assets/copy copied)
 * - Date: 2026-12-29
 */

function finiteNum(val, fallback) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function clamp(val, min, max) {
  const n = Number(val)
  if (n === Infinity) return max
  if (n === -Infinity) return min
  if (!Number.isFinite(n)) return min
  if (n < min) return min
  if (n > max) return max
  return n
}

function round3(val) {
  return Number(finiteNum(val, 0).toFixed(3))
}

function normalizeSamples(input, durationSec) {
  if (Array.isArray(input)) {
    return input
      .filter((s) => s && typeof s === 'object')
      .map((s, idx) => {
        const t = finiteNum(s.t, input.length > 1 ? (idx / (input.length - 1)) * durationSec : 0)
        const energy = clamp(finiteNum(s.energy ?? s.motion ?? s.delta, 0), 0, 100)
        const shot = s.shot !== undefined ? String(s.shot) : undefined
        const isCut = s.isCut === true
        return { t: round3(Math.max(0, t)), energy: round3(energy), shot, isCut }
      })
      .sort((a, b) => a.t - b.t)
  }

  // Fallback when passed an `auditStageMotionTelemetry` result or `telemetry` summary object
  const tlm = input && input.telemetry && typeof input.telemetry === 'object' ? input.telemetry : (input && typeof input === 'object' ? input : {})
  const dur = Math.max(0.5, finiteNum(tlm.durationSec, durationSec))
  const count = Math.max(2, Math.round(clamp(finiteNum(tlm.sampledFrames, 16), 2, 120)))
  const shotCount = Math.max(1, Math.round(finiteNum(tlm.shotCount, 1)))
  const staticRatio = clamp(finiteNum(tlm.staticFrameRatio, 0), 0, 1)
  const baseEnergy = clamp(finiteNum(tlm.cameraDeltaAvg, 0.25) * 1.4, 0, 1)
  const spread = clamp(finiteNum(tlm.beatEnergySpread, 0.2), 0, 1)
  const out = []
  let prevShot = -1
  for (let i = 0; i < count; i += 1) {
    const frac = count > 1 ? i / (count - 1) : 0
    const t = frac * dur
    const shotIdx = Math.min(shotCount - 1, Math.floor(frac * shotCount))
    const isCut = prevShot !== -1 && shotIdx !== prevShot
    prevShot = shotIdx
    const wave = 0.5 + 0.5 * Math.sin(frac * Math.PI * 2 * Math.max(1, shotCount * 0.5))
    const energy = clamp((baseEnergy * (1 - staticRatio * 0.7)) + wave * spread * 0.5, 0, 1)
    out.push({ t: round3(t), energy: round3(energy), shot: `shot-${shotIdx}`, isCut })
  }
  return out
}

/**
 * Analyzes motion energy and shot transitions into a standard `pace.json` structure.
 */
export function analyzeStagePace(telemetryOrSamples, options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const tlm = telemetryOrSamples && telemetryOrSamples.telemetry && typeof telemetryOrSamples.telemetry === 'object'
    ? telemetryOrSamples.telemetry
    : (!Array.isArray(telemetryOrSamples) && telemetryOrSamples && typeof telemetryOrSamples === 'object' ? telemetryOrSamples : {})

  const samplesRaw = Array.isArray(telemetryOrSamples)
    ? telemetryOrSamples
    : (Array.isArray(opts.samples) ? opts.samples : null)

  const inferredDur = samplesRaw && samplesRaw.length > 0
    ? Math.max(...samplesRaw.map((s) => finiteNum(s?.t, 0)))
    : finiteNum(tlm.durationSec, 8)
  const durationSec = round3(clamp(finiteNum(opts.durationSec, inferredDur > 0 ? inferredDur : 8), 0.5, 600))
  const windowSec = round3(clamp(finiteNum(opts.windowSec, durationSec <= 6 ? 1.0 : 2.0), 0.25, durationSec))
  const deadThreshold = clamp(finiteNum(opts.deadThreshold, 0.08), 0, 1)

  const samples = normalizeSamples(samplesRaw || telemetryOrSamples, durationSec)

  // Count cuts from explicit `isCut` flags, shot label changes, or telemetry fallback
  let cutCount = 0
  let sawShotLabels = false
  let prevShot = null
  for (const s of samples) {
    if (s.isCut) {
      cutCount += 1
      if (s.shot !== undefined) {
        sawShotLabels = true
        prevShot = s.shot
      }
    } else if (s.shot !== undefined) {
      sawShotLabels = true
      if (prevShot !== null && s.shot !== prevShot) cutCount += 1
      prevShot = s.shot
    }
  }
  if (cutCount === 0 && !sawShotLabels && Number.isFinite(Number(tlm.shotCount)) && Number(tlm.shotCount) > 1) {
    cutCount = Math.round(Number(tlm.shotCount) - 1)
  }
  const cutDensityPerMin = round3(durationSec > 0 ? (cutCount / durationSec) * 60 : 0)

  // Build windowed energy curve
  const numWindows = Math.max(1, Math.ceil(durationSec / windowSec))
  const energyCurve = []
  for (let w = 0; w < numWindows; w += 1) {
    const startSec = round3(w * windowSec)
    const endSec = round3(Math.min(durationSec, (w + 1) * windowSec))
    const inWin = samples.filter((s) => {
      if (w === numWindows - 1) return s.t >= startSec && s.t <= endSec + 1e-6
      return s.t >= startSec && s.t < endSec
    })
    const meanEnergy = inWin.length > 0
      ? round3(inWin.reduce((acc, s) => acc + s.energy, 0) / inWin.length)
      : 0
    const cutsInWin = inWin.filter((s) => s.isCut).length
    energyCurve.push({
      startSec,
      endSec,
      avgEnergy: meanEnergy,
      sampleCount: inWin.length,
      cuts: cutsInWin,
    })
  }

  let quietestWindow = energyCurve[0]
  let busiestWindow = energyCurve[0]
  for (const win of energyCurve) {
    if (win.avgEnergy < quietestWindow.avgEnergy) quietestWindow = win
    if (win.avgEnergy > busiestWindow.avgEnergy) busiestWindow = win
  }

  // Merge consecutive low-energy windows into `deadStretches`
  const deadStretches = []
  let active = null
  for (const win of energyCurve) {
    if (win.avgEnergy <= deadThreshold) {
      if (!active) {
        active = { startSec: win.startSec, endSec: win.endSec, durationSec: round3(win.endSec - win.startSec), avgEnergy: win.avgEnergy, _sum: win.avgEnergy, _n: 1 }
      } else {
        active.endSec = win.endSec
        active.durationSec = round3(active.endSec - active.startSec)
        active._sum += win.avgEnergy
        active._n += 1
        active.avgEnergy = round3(active._sum / active._n)
      }
    } else if (active) {
      deadStretches.push({ startSec: active.startSec, endSec: active.endSec, durationSec: active.durationSec, avgEnergy: active.avgEnergy })
      active = null
    }
  }
  if (active) {
    deadStretches.push({ startSec: active.startSec, endSec: active.endSec, durationSec: active.durationSec, avgEnergy: active.avgEnergy })
  }

  const notes = []
  const maxDeadSec = deadStretches.reduce((m, d) => Math.max(m, d.durationSec), 0)
  let verdict = 'BALANCED'
  if (maxDeadSec >= windowSec * 1.5 || deadStretches.length >= 2) {
    verdict = 'DRAGGING'
    notes.push(`detected ${deadStretches.length} low-energy stretch(es) up to ${maxDeadSec}s below threshold ${deadThreshold}`)
  } else if (cutDensityPerMin > 90) {
    verdict = 'FRANTIC'
    notes.push(`cut density is high (${cutDensityPerMin} cuts/min)`)
  } else if (cutCount === 0 && durationSec >= 6 && busiestWindow.avgEnergy < 0.25) {
    verdict = 'FLAT'
    notes.push('no shot cuts and low peak energy across the full duration')
  } else {
    notes.push(`pacing balanced across ${numWindows} window(s) (${cutDensityPerMin} cuts/min)`)
  }

  if (quietestWindow) {
    notes.push(`quietest: ${quietestWindow.startSec}s–${quietestWindow.endSec}s (energy=${quietestWindow.avgEnergy})`)
  }
  if (busiestWindow) {
    notes.push(`busiest: ${busiestWindow.startSec}s–${busiestWindow.endSec}s (energy=${busiestWindow.avgEnergy})`)
  }

  return {
    durationSec,
    windowSec,
    cutCount,
    cutDensityPerMin,
    quietestWindow: quietestWindow
      ? { startSec: quietestWindow.startSec, endSec: quietestWindow.endSec, avgEnergy: quietestWindow.avgEnergy }
      : null,
    busiestWindow: busiestWindow
      ? { startSec: busiestWindow.startSec, endSec: busiestWindow.endSec, avgEnergy: busiestWindow.avgEnergy }
      : null,
    energyCurve,
    deadStretches,
    verdict,
    notes,
  }
}
