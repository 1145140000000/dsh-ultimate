import { moveAudioClip, updateAudioClip } from './audio-edit-project.js'

const finite = value => Number.isFinite(Number(value))
function positive(value, name) {
  if (!finite(value) || Number(value) <= 0) throw new RangeError(`${name} must be a positive finite number`)
  return Number(value)
}

/** Convert between timeline seconds and viewport pixels using one shared timebase. */
export function createAudioTimelineViewport({ startSec = 0, endSec, widthPx } = {}) {
  const start = Number(startSec)
  const end = positive(Number(endSec) - start, 'visible duration') + start
  const width = positive(widthPx, 'widthPx')
  if (!finite(start) || start < 0) throw new RangeError('startSec must be finite and >= 0')
  return Object.freeze({
    startSec: start, endSec: end, widthPx: width,
    secondsToPixels(seconds) { if (!finite(seconds)) throw new TypeError('seconds must be finite'); return (Number(seconds) - start) * width / (end - start) },
    pixelsToSeconds(px) { if (!finite(px)) throw new TypeError('px must be finite'); return start + Number(px) * (end - start) / width },
    durationSec: end - start,
  })
}

/** Quantize time to the nearest sample; avoids floating-point drift in edit operations. */
export function quantizeAudioTime(seconds, sampleRate = 48000) {
  if (!finite(seconds) || Number(seconds) < 0) throw new RangeError('seconds must be finite and >= 0')
  if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 192000) throw new RangeError('invalid sampleRate')
  return Math.round(Number(seconds) * sampleRate) / sampleRate
}

/** Snap to the nearest grid or supplied marker only when within pixel tolerance. */
export function snapAudioTime(seconds, { viewport, tolerancePx = 8, gridSec = 0, markers = [] } = {}) {
  if (!finite(seconds)) throw new TypeError('seconds must be finite')
  if (!viewport || typeof viewport.secondsToPixels !== 'function') throw new TypeError('viewport is required')
  if (!finite(tolerancePx) || Number(tolerancePx) < 0) throw new RangeError('tolerancePx must be >= 0')
  const candidates = []
  if (finite(gridSec) && Number(gridSec) > 0) candidates.push(Math.round(Number(seconds) / Number(gridSec)) * Number(gridSec))
  for (const marker of markers) if (finite(marker) && Number(marker) >= 0) candidates.push(Number(marker))
  let best = null
  for (const candidate of candidates) {
    const distancePx = Math.abs(viewport.secondsToPixels(candidate) - viewport.secondsToPixels(Number(seconds)))
    if (distancePx <= Number(tolerancePx) && (!best || distancePx < best.distancePx)) best = { timeSec: candidate, distancePx }
  }
  return best ? { ...best, snapped: true } : { timeSec: Number(seconds), distancePx: 0, snapped: false }
}

/** Apply sample-accurate drag placement; source in/out are deliberately preserved. */
export function placeAudioClip(project, clipId, { at, trackId, snap } = {}) {
  const time = quantizeAudioTime(snap?.timeSec ?? at, project.sampleRate)
  return moveAudioClip(project, clipId, { at: time, trackId })
}

/** Change clip gain without altering its timeline placement or source range. */
export function setAudioClipGain(project, clipId, gainDb) {
  return updateAudioClip(project, clipId, { gainDb })
}
