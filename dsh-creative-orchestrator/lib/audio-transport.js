const finite = value => Number.isFinite(Number(value))
const clone = value => structuredClone(value)

function boundedTime(value, durationSec, name = 'positionSec') {
  if (!finite(value) || Number(value) < 0) throw new RangeError(`${name} must be finite and >= 0`)
  return Math.min(Number(durationSec), Number(value))
}

function normalizeLoop(loop, durationSec) {
  if (loop == null || loop.enabled === false) return { enabled: false, startSec: 0, endSec: durationSec }
  const startSec = boundedTime(loop.startSec, durationSec, 'loop.startSec')
  const endSec = boundedTime(loop.endSec, durationSec, 'loop.endSec')
  if (endSec <= startSec) throw new RangeError('loop endSec must be greater than startSec')
  return { enabled: true, startSec, endSec }
}

/** Deterministic transport state. The host supplies monotonic nowMs; this module never starts timers or touches audio devices. */
export function createAudioTransport({ id, projectId, durationSec, sampleRate = 48000, positionSec = 0, loop = null, nowMs = 0 } = {}) {
  if (typeof id !== 'string' || !id.trim()) throw new TypeError('transport id is required')
  if (typeof projectId !== 'string' || !projectId.trim()) throw new TypeError('projectId is required')
  if (!finite(durationSec) || Number(durationSec) < 0 || Number(durationSec) > 86400) throw new RangeError('durationSec must be within [0, 86400]')
  if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 192000) throw new RangeError('invalid sampleRate')
  if (!finite(nowMs) || Number(nowMs) < 0) throw new RangeError('nowMs must be finite and >= 0')
  const duration = Number(durationSec)
  const loopRange = normalizeLoop(loop, duration)
  const position = boundedTime(positionSec, duration)
  return { id, projectId, durationSec: duration, sampleRate, status: 'stopped', positionSec: position, loop: loopRange, anchorPositionSec: position, anchorNowMs: Number(nowMs), revision: 0, updatedAt: new Date().toISOString() }
}

function positionAt(state, nowMs) {
  if (state.status !== 'playing') return state.positionSec
  if (!finite(nowMs) || Number(nowMs) < state.anchorNowMs) throw new RangeError('nowMs must be monotonic and >= anchorNowMs')
  const elapsed = (Number(nowMs) - state.anchorNowMs) / 1000
  let position = state.anchorPositionSec + elapsed
  if (state.loop.enabled) {
    const span = state.loop.endSec - state.loop.startSec
    if (position >= state.loop.endSec) position = state.loop.startSec + ((position - state.loop.startSec) % span)
  } else position = Math.min(state.durationSec, position)
  return Math.round(position * state.sampleRate) / state.sampleRate
}

function commit(state, patch) {
  return { ...state, ...patch, revision: state.revision + 1, updatedAt: new Date().toISOString() }
}

export function commandAudioTransport(input, { action, nowMs = 0, positionSec, loop } = {}) {
  if (!input || typeof input !== 'object') throw new TypeError('transport state is required')
  const state = clone(input)
  if (!['play', 'pause', 'stop', 'seek', 'set-loop', 'clear-loop', 'tick'].includes(action)) throw new RangeError(`unsupported transport action: ${action}`)
  const current = positionAt(state, Number(nowMs))
  if (action === 'play') {
    if (state.durationSec === 0) throw new Error('cannot play an empty project')
    let start = current
    if (state.loop.enabled && (start < state.loop.startSec || start >= state.loop.endSec)) start = state.loop.startSec
    if (!state.loop.enabled && start >= state.durationSec) start = 0
    return commit(state, { status: 'playing', positionSec: start, anchorPositionSec: start, anchorNowMs: Number(nowMs) })
  }
  if (action === 'pause') return commit(state, { status: 'paused', positionSec: current, anchorPositionSec: current, anchorNowMs: Number(nowMs) })
  if (action === 'stop') return commit(state, { status: 'stopped', positionSec: 0, anchorPositionSec: 0, anchorNowMs: Number(nowMs) })
  if (action === 'seek') {
    const target = boundedTime(positionSec, state.durationSec)
    const position = state.loop.enabled && target >= state.loop.endSec ? state.loop.startSec : target
    return commit(state, { positionSec: position, anchorPositionSec: position, anchorNowMs: Number(nowMs) })
  }
  if (action === 'set-loop') {
    const nextLoop = normalizeLoop(loop, state.durationSec)
    let position = current
    if (nextLoop.enabled && (position < nextLoop.startSec || position >= nextLoop.endSec)) position = nextLoop.startSec
    return commit(state, { loop: nextLoop, positionSec: position, anchorPositionSec: position, anchorNowMs: Number(nowMs) })
  }
  if (action === 'clear-loop') return commit(state, { loop: { enabled: false, startSec: 0, endSec: state.durationSec }, positionSec: current, anchorPositionSec: current, anchorNowMs: Number(nowMs) })
  const position = current
  const status = state.status === 'playing' && !state.loop.enabled && position >= state.durationSec ? 'stopped' : state.status
  return commit(state, { status, positionSec: position, anchorPositionSec: position, anchorNowMs: Number(nowMs) })
}

export function getAudioTransportPosition(state, nowMs) {
  return positionAt(state, Number(nowMs))
}
