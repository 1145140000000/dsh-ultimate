/**
 * Production Evidence Chain (`ProductionManifest`) — `v3.0.73` (pure self-authored ESM).
 *
 * Binds stage HTML, configuration, capture plan, telemetry, gate verdicts, and final
 * MP4 artifact hashes/specs under a tamper-evident canonical SHA-256 `manifestDigest`.
 *
 * Strict state machine:
 * - `COMMITTED`: all hashes present, gates green (determinism === PASS when provided),
 *   MP4 hash matches, and MP4 probe specs satisfy expectations.
 * - `STALE`: current stageHtml / config / capturePlan hash differs from manifest record.
 * - `INVALID`: `manifestDigest` mismatch (tampering), MP4 hash mismatch, or MP4 spec failure
 *   (wrong resolution, wrong fps, truncated duration, missing required audio).
 * - `PENDING`: MP4 artifact not yet produced/verified or a gate is pending/INCONCLUSIVE.
 */

import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const BLOCKED_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function sanitizeForCanonical(value, depth = 0) {
  if (depth > 16) return null
  if (value === null || value === undefined) return null
  const t = typeof value
  if (t === 'boolean' || t === 'string') return value
  if (t === 'number') {
    if (Number.isNaN(value)) return { __dshType: 'number', value: 'NaN' }
    if (value === Infinity) return { __dshType: 'number', value: 'Infinity' }
    if (value === -Infinity) return { __dshType: 'number', value: '-Infinity' }
    return Object.is(value, -0) ? 0 : value
  }
  if (t === 'bigint') return { __dshType: 'bigint', value: value.toString() }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForCanonical(item, depth + 1))
  }
  if (isPlainObject(value)) {
    const out = {}
    const keys = Object.keys(value).sort()
    for (const k of keys) {
      if (BLOCKED_PROTO_KEYS.has(k)) continue
      const v = value[k]
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue
      Object.defineProperty(out, k, {
        value: sanitizeForCanonical(v, depth + 1),
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
    return out
  }
  return String(value)
}

function canonicalSerialize(value) {
  if (Buffer.isBuffer(value)) return value
  if (value instanceof Uint8Array || value instanceof Uint8ClampedArray) {
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength)
  }
  if (typeof value === 'string') {
    return Buffer.from(`str:${value}`, 'utf8')
  }
  const normalized = sanitizeForCanonical(value)
  return Buffer.from(`json:${JSON.stringify(normalized)}`, 'utf8')
}

/**
 * Deterministic SHA-256 hash over bytes, strings, or canonically sorted JSON values.
 * Key-order independent for plain objects and strictly distinguishes types (e.g. "1" vs 1).
 */
export function sha256Canonical(input) {
  const buf = canonicalSerialize(input)
  return createHash('sha256').update(buf).digest('hex')
}

function computeFileHashAndSize(filePath) {
  if (typeof filePath !== 'string' || !filePath.trim()) return null
  if (filePath.includes('\0')) return null
  if (!existsSync(filePath)) return null
  const st = statSync(filePath)
  if (!st.isFile() || st.size <= 0) return null
  const bytes = readFileSync(filePath)
  return {
    bytes: st.size,
    hash: createHash('sha256').update(bytes).digest('hex'),
  }
}

function parseRatioFps(rateStr) {
  if (typeof rateStr !== 'string') return null
  const m = rateStr.trim().match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/)
  if (m) {
    const num = Number(m[1])
    const den = Number(m[2])
    return den > 0 && Number.isFinite(num / den) ? Number((num / den).toFixed(3)) : null
  }
  const n = Number(rateStr)
  return Number.isFinite(n) && n > 0 ? Number(n.toFixed(3)) : null
}

/**
 * Safely probes MP4 container/stream specs using `ffprobe` via `execFileSync` (shell-free).
 * Returns `{ available: false, reason }` honestly if `ffprobe` or the file is unavailable.
 */
export function probeMp4Specs(mp4Path, options = {}) {
  const p = typeof mp4Path === 'string' ? mp4Path.trim() : ''
  if (!p || p.includes('\0') || !existsSync(p)) {
    return { available: false, reason: 'mp4 file not found' }
  }
  const ffprobeBin = typeof options.ffprobePath === 'string' && options.ffprobePath.trim()
    ? options.ffprobePath.trim()
    : 'ffprobe'
  try {
    const raw = execFileSync(ffprobeBin, [
      '-v', 'error',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      p,
    ], { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'] })
    const parsed = JSON.parse(raw)
    const streams = Array.isArray(parsed.streams) ? parsed.streams : []
    const video = streams.find((s) => s && s.codec_type === 'video') || null
    const audio = streams.find((s) => s && s.codec_type === 'audio') || null
    const durationRaw = Number(parsed.format?.duration ?? video?.duration)
    const widthRaw = Number(video?.width)
    const heightRaw = Number(video?.height)
    const fps = parseRatioFps(video?.avg_frame_rate || video?.r_frame_rate)
    return {
      available: true,
      width: Number.isFinite(widthRaw) && widthRaw > 0 ? widthRaw : null,
      height: Number.isFinite(heightRaw) && heightRaw > 0 ? heightRaw : null,
      fps,
      durationSec: Number.isFinite(durationRaw) && durationRaw > 0 ? Number(durationRaw.toFixed(3)) : null,
      hasVideo: Boolean(video),
      hasAudio: Boolean(audio),
      videoCodec: video?.codec_name ? String(video.codec_name) : null,
      audioCodec: audio?.codec_name ? String(audio.codec_name) : null,
    }
  } catch (err) {
    return { available: false, reason: String(err?.message || err).slice(0, 200) }
  }
}

function normalizeGateSummary(gate, fallbackStatus = 'unverified') {
  if (!gate || typeof gate !== 'object') {
    return { status: fallbackStatus, passed: null, score: null, violationsCount: 0 }
  }
  const status = typeof gate.status === 'string'
    ? gate.status
    : (gate.passed === true ? 'passed' : (gate.passed === false ? 'failed' : fallbackStatus))
  const passed = typeof gate.passed === 'boolean' ? gate.passed : (status === 'passed' || status === 'PASS' ? true : (status === 'failed' || status === 'FAIL' ? false : null))
  const score = Number.isFinite(Number(gate.score)) ? Number(gate.score) : null
  const violationsCount = Array.isArray(gate.violations) ? gate.violations.length : (Number.isFinite(Number(gate.violationsCount)) ? Number(gate.violationsCount) : 0)
  return { status, passed, score, violationsCount }
}

function normalizeDeterminismSummary(det) {
  if (!det || typeof det !== 'object') {
    return { status: 'INCONCLUSIVE', deterministic: null, checkedFrames: 0 }
  }
  const rawStatus = String(det.status || '').toUpperCase()
  const status = (rawStatus === 'PASS' || rawStatus === 'FAIL' || rawStatus === 'INCONCLUSIVE')
    ? rawStatus
    : (det.deterministic === true ? 'PASS' : (det.deterministic === false ? 'FAIL' : 'INCONCLUSIVE'))
  const deterministic = status === 'PASS' ? true : (status === 'FAIL' ? false : null)
  const checkedFrames = Number.isFinite(Number(det.checkedFrames)) ? Number(det.checkedFrames) : 0
  return { status, deterministic, checkedFrames }
}

function validateProbeAgainstExpected(probe, expected) {
  const issues = []
  if (!expected || typeof expected !== 'object') return issues
  if (!probe || probe.available !== true) {
    // Only fail if caller explicitly requires specs and probe is missing
    if (expected.requireProbe === true) {
      issues.push('mp4 probe unavailable while requireProbe=true')
    }
    return issues
  }
  if (probe.hasVideo === false) {
    issues.push('mp4 is missing video stream')
  }
  if (expected.width !== undefined && Number.isFinite(Number(expected.width))) {
    if (Number(probe.width) !== Number(expected.width)) {
      issues.push(`width mismatch (got=${probe.width}, expected=${expected.width})`)
    }
  }
  if (expected.height !== undefined && Number.isFinite(Number(expected.height))) {
    if (Number(probe.height) !== Number(expected.height)) {
      issues.push(`height mismatch (got=${probe.height}, expected=${expected.height})`)
    }
  }
  if (expected.fps !== undefined && Number.isFinite(Number(expected.fps))) {
    const tolFps = Number.isFinite(Number(expected.fpsTolerance)) ? Math.max(0, Number(expected.fpsTolerance)) : 0.5
    if (!Number.isFinite(Number(probe.fps)) || Math.abs(Number(probe.fps) - Number(expected.fps)) > tolFps) {
      issues.push(`fps mismatch (got=${probe.fps}, expected=${expected.fps}±${tolFps})`)
    }
  }
  if (expected.durationSec !== undefined && Number.isFinite(Number(expected.durationSec))) {
    const tolDur = Number.isFinite(Number(expected.durationToleranceSec)) ? Math.max(0, Number(expected.durationToleranceSec)) : 0.25
    if (!Number.isFinite(Number(probe.durationSec)) || Math.abs(Number(probe.durationSec) - Number(expected.durationSec)) > tolDur) {
      issues.push(`duration mismatch (got=${probe.durationSec}s, expected=${expected.durationSec}s±${tolDur}s)`)
    }
  }
  if (expected.requireAudio === true && probe.hasAudio !== true) {
    issues.push('mp4 is missing required audio stream')
  }
  return issues
}

function computeManifestDigest(payload) {
  const core = {
    schemaVersion: payload.schemaVersion,
    stageHash: payload.stageHash,
    configHash: payload.configHash,
    capturePlanHash: payload.capturePlanHash,
    telemetryHash: payload.telemetryHash,
    gates: payload.gates,
    artifact: payload.artifact,
    expected: payload.expected,
    status: payload.status,
  }
  return sha256Canonical(core)
}

/**
 * Builds a tamper-evident `ProductionManifest` binding stage, config, plan, telemetry,
 * gates, and artifact hash/specs.
 */
export function buildProductionManifest(input = {}) {
  const opts = (input && typeof input === 'object' && !Array.isArray(input)) ? input : {}
  const stageHash = opts.stageHtml !== undefined ? sha256Canonical(String(opts.stageHtml)) : null
  const configHash = opts.config !== undefined ? sha256Canonical(opts.config) : null
  const capturePlanHash = opts.capturePlan !== undefined ? sha256Canonical(opts.capturePlan) : null
  const telemetryHash = opts.telemetry !== undefined ? sha256Canonical(opts.telemetry) : null

  const gates = {
    antiPptGate: normalizeGateSummary(opts.antiPptGate),
    tasteGate: normalizeGateSummary(opts.tasteGate),
    determinism: normalizeDeterminismSummary(opts.determinism),
  }

  let mp4Path = typeof opts.mp4Path === 'string' && opts.mp4Path.trim() ? opts.mp4Path.trim() : null
  let mp4Hash = typeof opts.mp4Hash === 'string' && /^[0-9a-f]{64}$/i.test(opts.mp4Hash.trim()) ? opts.mp4Hash.trim().toLowerCase() : null
  let mp4Bytes = Number.isFinite(Number(opts.mp4Bytes)) && Number(opts.mp4Bytes) > 0 ? Math.round(Number(opts.mp4Bytes)) : null

  if (Buffer.isBuffer(opts.mp4Bytes) || opts.mp4Bytes instanceof Uint8Array) {
    const b = Buffer.isBuffer(opts.mp4Bytes) ? opts.mp4Bytes : Buffer.from(opts.mp4Bytes)
    mp4Bytes = b.length
    mp4Hash = b.length > 0 ? createHash('sha256').update(b).digest('hex') : null
  } else if (!mp4Hash && mp4Path) {
    const fileInfo = computeFileHashAndSize(mp4Path)
    if (fileInfo) {
      mp4Hash = fileInfo.hash
      mp4Bytes = fileInfo.bytes
    }
  }

  const probe = opts.mp4Probe && typeof opts.mp4Probe === 'object' ? sanitizeForCanonical(opts.mp4Probe) : null
  const expected = opts.expected && typeof opts.expected === 'object' ? sanitizeForCanonical(opts.expected) : null

  const probeIssues = validateProbeAgainstExpected(probe, expected)
  const gatesFailed = gates.antiPptGate.passed === false || gates.tasteGate.passed === false || gates.determinism.status === 'FAIL'
  const gatesPending = gates.antiPptGate.passed === null || gates.tasteGate.passed === null || gates.determinism.status === 'INCONCLUSIVE'
  const hashesComplete = Boolean(stageHash && configHash && capturePlanHash && telemetryHash)

  let status = 'PENDING'
  const statusReasons = []
  if (probeIssues.length > 0) {
    status = 'INVALID'
    statusReasons.push(...probeIssues)
  } else if (gatesFailed) {
    status = 'PENDING'
    statusReasons.push('one or more gates failed')
  } else if (!hashesComplete || !mp4Hash || gatesPending) {
    status = 'PENDING'
    if (!hashesComplete) statusReasons.push('missing input hashes')
    if (!mp4Hash) statusReasons.push('missing final mp4 artifact hash')
    if (gatesPending) statusReasons.push('one or more gates pending or INCONCLUSIVE')
  } else {
    status = 'COMMITTED'
  }

  const payload = {
    schemaVersion: 'dsh.production-manifest.v1',
    createdAt: typeof opts.createdAt === 'string' ? opts.createdAt : new Date().toISOString(),
    stageHash,
    configHash,
    capturePlanHash,
    telemetryHash,
    gates,
    artifact: {
      mp4Path,
      mp4Hash,
      mp4Bytes,
      probe,
    },
    expected,
    status,
    statusReasons,
  }
  payload.manifestDigest = computeManifestDigest(payload)
  return payload
}

/**
 * Independently recomputes digest, input hashes, and artifact hash/specs to verify a manifest.
 */
export function verifyProductionManifest(manifest, context = {}) {
  const ctx = (context && typeof context === 'object' && !Array.isArray(context)) ? context : {}
  const reasons = []
  const checks = {
    digestValid: false,
    stageMatch: null,
    configMatch: null,
    capturePlanMatch: null,
    artifactMatch: null,
    probeValid: null,
    keyframeCheckValid: null,
  }

  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { status: 'INVALID', committed: false, reasons: ['manifest must be a plain object'], checks }
  }

  // 1. Tamper detection via canonical manifestDigest
  const expectedDigest = computeManifestDigest(manifest)
  if (typeof manifest.manifestDigest !== 'string' || manifest.manifestDigest !== expectedDigest) {
    reasons.push('manifestDigest mismatch (manifest may have been tampered with)')
    return { status: 'INVALID', committed: false, reasons, checks }
  }
  checks.digestValid = true

  // 2. Staleness detection against current inputs
  const staleReasons = []
  if (ctx.stageHtml !== undefined) {
    const curStageHash = sha256Canonical(String(ctx.stageHtml))
    checks.stageMatch = curStageHash === manifest.stageHash
    if (!checks.stageMatch) staleReasons.push('stageHtml hash mismatch (STALE)')
  }
  if (ctx.config !== undefined) {
    const curConfigHash = sha256Canonical(ctx.config)
    checks.configMatch = curConfigHash === manifest.configHash
    if (!checks.configMatch) staleReasons.push('config hash mismatch (STALE)')
  }
  if (ctx.capturePlan !== undefined) {
    const curPlanHash = sha256Canonical(ctx.capturePlan)
    checks.capturePlanMatch = curPlanHash === manifest.capturePlanHash
    if (!checks.capturePlanMatch) staleReasons.push('capturePlan hash mismatch (STALE)')
  }

  // 3. Artifact byte/hash verification
  const invalidReasons = []
  let resolvedMp4Hash = null
  if (ctx.mp4BytesOrPath !== undefined && ctx.mp4BytesOrPath !== null) {
    if (Buffer.isBuffer(ctx.mp4BytesOrPath) || ctx.mp4BytesOrPath instanceof Uint8Array) {
      const b = Buffer.isBuffer(ctx.mp4BytesOrPath) ? ctx.mp4BytesOrPath : Buffer.from(ctx.mp4BytesOrPath)
      resolvedMp4Hash = b.length > 0 ? createHash('sha256').update(b).digest('hex') : null
    } else if (typeof ctx.mp4BytesOrPath === 'string') {
      const fileInfo = computeFileHashAndSize(ctx.mp4BytesOrPath)
      resolvedMp4Hash = fileInfo ? fileInfo.hash : null
    }
    if (!resolvedMp4Hash) {
      checks.artifactMatch = false
      invalidReasons.push('mp4 artifact missing or unreadable')
    } else if (!manifest.artifact?.mp4Hash) {
      checks.artifactMatch = false
      invalidReasons.push('manifest has no recorded mp4Hash')
    } else {
      checks.artifactMatch = resolvedMp4Hash === manifest.artifact.mp4Hash
      if (!checks.artifactMatch) invalidReasons.push('mp4Hash mismatch (artifact does not match manifest)')
    }
  }

  // 4. Probe spec verification
  const effectiveProbe = ctx.mp4Probe !== undefined ? ctx.mp4Probe : manifest.artifact?.probe
  const effectiveExpected = ctx.expected !== undefined ? ctx.expected : manifest.expected
  if (effectiveExpected && typeof effectiveExpected === 'object') {
    const pIssues = validateProbeAgainstExpected(effectiveProbe, effectiveExpected)
    checks.probeValid = pIssues.length === 0
    invalidReasons.push(...pIssues)
  }

  // 5. Keyframe integrity check (when provided)
  if (ctx.keyframeCheck !== undefined && ctx.keyframeCheck !== null) {
    const kfOk = Boolean(ctx.keyframeCheck && ctx.keyframeCheck.ok === true)
    checks.keyframeCheckValid = kfOk
    if (!kfOk) {
      const miss = Array.isArray(ctx.keyframeCheck?.missing) ? ctx.keyframeCheck.missing.length : 0
      const emp = Array.isArray(ctx.keyframeCheck?.empty) ? ctx.keyframeCheck.empty.length : 0
      invalidReasons.push(`keyframe check failed (missing=${miss}, empty=${emp})`)
    }
  }

  if (invalidReasons.length > 0) {
    return { status: 'INVALID', committed: false, reasons: [...invalidReasons, ...staleReasons], checks }
  }
  if (staleReasons.length > 0) {
    return { status: 'STALE', committed: false, reasons: staleReasons, checks }
  }

  const gates = manifest.gates || {}
  const detStatus = String(gates.determinism?.status || 'INCONCLUSIVE').toUpperCase()
  const isCommitted =
    manifest.status === 'COMMITTED' &&
    Boolean(manifest.artifact?.mp4Hash) &&
    gates.antiPptGate?.passed === true &&
    gates.tasteGate?.passed === true &&
    detStatus === 'PASS'

  if (!isCommitted) {
    const pReasons = Array.isArray(manifest.statusReasons) && manifest.statusReasons.length > 0
      ? [...manifest.statusReasons]
      : ['manifest is not COMMITTED']
    return { status: 'PENDING', committed: false, reasons: pReasons, checks }
  }

  return { status: 'COMMITTED', committed: true, reasons: [], checks }
}

/**
 * Verifies that captured keyframe files exist and are non-empty (`size > 0`).
 * Accepts either a directory path or an explicit array of frame file paths.
 */
export function verifyCapturedKeyframes(frameDirOrList, options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const expectedCount = Number.isFinite(Number(opts.expectedCount)) && Number(opts.expectedCount) > 0
    ? Math.round(Number(opts.expectedCount))
    : null
  const missing = []
  const empty = []
  const valid = []

  if (Array.isArray(frameDirOrList)) {
    for (const raw of frameDirOrList) {
      const p = String(raw ?? '').trim()
      if (!p || p.includes('\0') || !existsSync(p)) {
        missing.push(p || '(empty)')
        continue
      }
      const st = statSync(p)
      if (!st.isFile() || st.size <= 0) {
        empty.push(p)
      } else {
        valid.push(p)
      }
    }
  } else if (typeof frameDirOrList === 'string' && frameDirOrList.trim()) {
    const dir = frameDirOrList.trim()
    if (dir.includes('\0') || !existsSync(dir)) {
      return { ok: false, totalChecked: 0, expectedCount, valid: [], missing: [dir], empty: [] }
    }
    const files = readdirSync(dir)
      .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
      .sort()
    for (const f of files) {
      const full = join(dir, f)
      const st = statSync(full)
      if (!st.isFile() || st.size <= 0) {
        empty.push(full)
      } else {
        valid.push(full)
      }
    }
  } else {
    return { ok: false, totalChecked: 0, expectedCount, valid: [], missing: ['(no frames source)'], empty: [] }
  }

  const totalChecked = valid.length + empty.length + missing.length
  const countShort = expectedCount !== null && valid.length < expectedCount
  if (countShort) {
    missing.push(`expected ${expectedCount} valid frame(s), got ${valid.length}`)
  }
  return {
    ok: missing.length === 0 && empty.length === 0 && !countShort && valid.length > 0,
    totalChecked,
    expectedCount,
    valid,
    missing,
    empty,
  }
}
