/**
 * Third-party Reference Notice
 * - Project: OpenFilm (`openfilm/openfilm`)
 * - Author: OpenFilm Contributors
 * - License: MIT
 * - Referenced mechanism: Pure `frame(t)` determinism contract with double-render raw RGBA frame hashing and strict PASS/FAIL/INCONCLUSIVE states
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no code/assets/copy copied)
 * - Date: 2026-12-29
 */

import { createHash } from 'node:crypto'
import vm from 'node:vm'

function normalizeByteBuffer(input) {
  if (Buffer.isBuffer(input)) return input
  if (input instanceof Uint8Array || input instanceof Uint8ClampedArray) {
    return Buffer.from(input.buffer, input.byteOffset, input.byteLength)
  }
  if (input instanceof ArrayBuffer) {
    return Buffer.from(input)
  }
  throw new TypeError('rgbaBuffer must be a Buffer, Uint8Array, Uint8ClampedArray, or ArrayBuffer')
}

/**
 * Computes a SHA-256 hex digest over raw decoded RGBA pixel bytes (never MP4 container bytes).
 */
export function computeRgbaFrameHash(rgbaBuffer) {
  const buf = normalizeByteBuffer(rgbaBuffer)
  if (buf.length === 0) {
    throw new Error('rgbaBuffer must be non-empty')
  }
  return createHash('sha256').update(buf).digest('hex')
}

function resolveFrameHash(frame) {
  if (frame === null || frame === undefined) return null
  if (typeof frame === 'string') {
    const s = frame.trim().toLowerCase()
    return /^[0-9a-f]{64}$/.test(s) ? s : null
  }
  if (Buffer.isBuffer(frame) || frame instanceof Uint8Array || frame instanceof Uint8ClampedArray || frame instanceof ArrayBuffer) {
    const buf = normalizeByteBuffer(frame)
    return buf.length > 0 ? computeRgbaFrameHash(buf) : null
  }
  if (typeof frame === 'object') {
    if (frame.rgba !== undefined) return resolveFrameHash(frame.rgba)
    if (frame.hash !== undefined) return resolveFrameHash(frame.hash)
  }
  return null
}

/**
 * Verifies determinism across two independent render passes of sampled timestamps.
 * Returns a strict 3-state verdict:
 * - `PASS`: assetsReady === true, timedOut !== true, all timestamps present and hashes identical
 * - `FAIL`: assetsReady === true, timedOut !== true, at least one timestamp hash differs
 * - `INCONCLUSIVE`: assetsReady !== true, timedOut === true, or any required frame is missing/invalid
 */
export function verifyDoubleRenderDeterminism(input = {}) {
  const opts = (input && typeof input === 'object' && !Array.isArray(input)) ? input : {}
  const assetsReady = opts.assetsReady === true
  const timedOut = opts.timedOut === true
  const framesA = Array.isArray(opts.framesA) ? opts.framesA : []
  const framesB = Array.isArray(opts.framesB) ? opts.framesB : []
  const rawTimestamps = Array.isArray(opts.timestamps) ? opts.timestamps : []

  const expectedCount = rawTimestamps.length > 0
    ? rawTimestamps.length
    : Math.max(framesA.length, framesB.length)
  const timestamps = rawTimestamps.length > 0
    ? rawTimestamps.map((t, i) => (Number.isFinite(Number(t)) ? Number(t) : i))
    : Array.from({ length: expectedCount }, (_, i) => i)

  const reasons = []
  if (!assetsReady) reasons.push('assets not ready')
  if (timedOut) reasons.push('render timed out')
  if (expectedCount === 0) reasons.push('no timestamps or frames provided')
  if (framesA.length < expectedCount || framesB.length < expectedCount) {
    reasons.push(`incomplete frame count (A=${framesA.length}, B=${framesB.length}, expected=${expectedCount})`)
  }

  if (reasons.length > 0) {
    return {
      status: 'INCONCLUSIVE',
      deterministic: null,
      checkedFrames: 0,
      timestamps,
      hashesA: [],
      hashesB: [],
      mismatchedTimestamps: [],
      reasons,
    }
  }

  const hashesA = []
  const hashesB = []
  const mismatchedTimestamps = []
  const missingTimestamps = []

  for (let i = 0; i < expectedCount; i += 1) {
    const hA = resolveFrameHash(framesA[i])
    const hB = resolveFrameHash(framesB[i])
    if (!hA || !hB) {
      missingTimestamps.push(timestamps[i])
      continue
    }
    hashesA.push(hA)
    hashesB.push(hB)
    if (hA !== hB) {
      mismatchedTimestamps.push(timestamps[i])
    }
  }

  if (missingTimestamps.length > 0) {
    return {
      status: 'INCONCLUSIVE',
      deterministic: null,
      checkedFrames: hashesA.length,
      timestamps,
      hashesA,
      hashesB,
      mismatchedTimestamps,
      reasons: [`missing or invalid frame hash at timestamp(s): ${missingTimestamps.join(', ')}`],
    }
  }

  if (mismatchedTimestamps.length > 0) {
    return {
      status: 'FAIL',
      deterministic: false,
      checkedFrames: expectedCount,
      timestamps,
      hashesA,
      hashesB,
      mismatchedTimestamps,
      reasons: [`RGBA hash mismatch at timestamp(s): ${mismatchedTimestamps.join(', ')}`],
    }
  }

  return {
    status: 'PASS',
    deterministic: true,
    checkedFrames: expectedCount,
    timestamps,
    hashesA,
    hashesB,
    mismatchedTimestamps: [],
    reasons: [],
  }
}

function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) return JSON.stringify(String(value))
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return '[' + value.map((item) => canonicalStringify(item)).join(',') + ']'
  }
  const keys = Object.keys(value).sort()
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalStringify(value[k])).join(',') + '}'
}

function createStageVmMock() {
  const makeEl = () => ({
    style: { setProperty: () => {} },
    classList: { add: () => {}, remove: () => {}, toggle: () => {} },
    setAttribute: () => {},
    getAttribute: () => null,
    appendChild: () => {},
    innerHTML: '',
    textContent: '',
  })
  const depthEls = [makeEl(), makeEl(), makeEl()]
  const wordEls = [makeEl(), makeEl(), makeEl()]
  const windowObj = {}
  const documentObj = {
    getElementById: () => makeEl(),
    querySelector: () => makeEl(),
    querySelectorAll: (sel) => (sel === '.depth-layer' ? depthEls : (sel === '.k-word' ? wordEls : [])),
    createElement: () => makeEl(),
  }
  return { windowObj, documentObj }
}

function runSingleVmPass(scriptSource, timestamps, timeoutMs) {
  const { windowObj, documentObj } = createStageVmMock()
  const sandbox = {
    window: windowObj,
    document: documentObj,
    location: { search: '?capture=1' },
    Math,
    Number,
    Array,
    Object,
    String,
    Boolean,
    JSON,
    console: { log: () => {}, warn: () => {}, error: () => {} },
    performance: { now: () => 0 },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
  }
  const ctx = vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false },
  })
  vm.runInContext(scriptSource, ctx, { timeout: timeoutMs })
  if (typeof windowObj.renderFrame !== 'function') {
    throw new Error('stage HTML did not register window.renderFrame(t)')
  }
  const snapshots = []
  for (const t of timestamps) {
    const state = windowObj.renderFrame(t)
    const canonical = canonicalStringify(state === undefined ? null : state)
    const hash = createHash('sha256').update(canonical, 'utf8').digest('hex')
    snapshots.push({ t, hash, state: state === undefined ? null : state })
  }
  return snapshots
}

/**
 * Evaluates a stage HTML's inline `window.renderFrame(t)` in two isolated `node:vm`
 * contexts across the provided timestamps to detect virtual-clock or RNG drift.
 */
export function verifyStageDeterminism(html, options = {}) {
  if (typeof html !== 'string' || !html.trim()) {
    return {
      status: 'INCONCLUSIVE',
      deterministic: null,
      checkedFrames: 0,
      timestamps: [],
      hashesA: [],
      hashesB: [],
      mismatchedTimestamps: [],
      reasons: ['stage HTML must be a non-empty string'],
    }
  }
  const match = html.match(/<script>([\s\S]*?)<\/script>/)
  if (!match) {
    return {
      status: 'INCONCLUSIVE',
      deterministic: null,
      checkedFrames: 0,
      timestamps: [],
      hashesA: [],
      hashesB: [],
      mismatchedTimestamps: [],
      reasons: ['stage HTML is missing an inline <script> block'],
    }
  }
  const timestamps = Array.isArray(options.timestamps) && options.timestamps.length > 0
    ? options.timestamps.map((t) => Number(t)).filter((n) => Number.isFinite(n) && n >= 0)
    : [0, 0.5, 1.5, 3.0, 5.5]
  if (timestamps.length === 0) {
    return {
      status: 'INCONCLUSIVE',
      deterministic: null,
      checkedFrames: 0,
      timestamps: [],
      hashesA: [],
      hashesB: [],
      mismatchedTimestamps: [],
      reasons: ['no valid non-negative timestamps provided'],
    }
  }
  const timeoutMs = Number.isFinite(Number(options.timeoutMs)) ? Math.max(100, Math.min(10000, Number(options.timeoutMs))) : 2000

  let passA
  let passB
  try {
    passA = runSingleVmPass(match[1], timestamps, timeoutMs)
    passB = runSingleVmPass(match[1], timestamps, timeoutMs)
  } catch (err) {
    return {
      status: 'INCONCLUSIVE',
      deterministic: null,
      checkedFrames: 0,
      timestamps,
      hashesA: [],
      hashesB: [],
      mismatchedTimestamps: [],
      reasons: [`vm execution error: ${err?.message || String(err)}`],
    }
  }

  return verifyDoubleRenderDeterminism({
    assetsReady: true,
    timedOut: false,
    timestamps,
    framesA: passA.map((s) => s.hash),
    framesB: passB.map((s) => s.hash),
  })
}
