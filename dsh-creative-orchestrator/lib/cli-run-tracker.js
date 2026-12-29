import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

export const ALLOWED_CLI_RUN_STATUSES = new Set([
  'queued',
  'running',
  'completed',
  'completed-dryrun',
  'failed',
  'aborted',
  'interrupted',
])

export const ALLOWED_RENDER_TARGETS = new Set(['local', 'colab'])

const MAX_CLI_RUNS = 30
const MAX_STRING_LIST = 50
const SAFE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,119}$/

export function resolveCliRunsFile(dataRoot) {
  const root = resolve(String(dataRoot || join(homedir(), '.dsh', 'creative-orchestrator')))
  return { root, file: join(root, 'cli-runs.json') }
}

function sanitizeString(value, maxLen = 200) {
  if (value === undefined || value === null) return undefined
  return String(value).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, maxLen)
}

function sanitizeStringArray(value) {
  if (value === undefined || value === null) return undefined
  if (!Array.isArray(value)) {
    throw new Error('preset/transition list must be an array of strings')
  }
  const seen = new Set()
  const out = []
  for (const item of value) {
    if (typeof item !== 'string') continue
    const clean = item.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80)
    if (!clean || seen.has(clean)) continue
    seen.add(clean)
    out.push(clean)
    if (out.length >= MAX_STRING_LIST) break
  }
  return out
}

export function resolveEffectiveSwitchState(config = {}, ruleToggles = {}) {
  const getRuleBool = (id, fallback = false) => {
    if (config?.rules && typeof config.rules[id] === 'boolean') return config.rules[id]
    if (ruleToggles?.[id] && typeof ruleToggles[id].enabled === 'boolean') return ruleToggles[id].enabled
    return fallback
  }
  const artEnabled = getRuleBool('autoArtText', false)
  const colabHintEnabled = getRuleBool('colabRemoteDefault', true)
  const colabConfigured = Boolean(config?.colab?.enabled && config?.colab?.endpoint)
  const defaultTarget = (colabHintEnabled && colabConfigured) ? 'colab' : 'local'
  return {
    artTextHint: {
      enabled: artEnabled,
      mode: 'prompt-soft-hint',
      persisted: true,
    },
    colabRenderHint: {
      enabled: colabHintEnabled,
      colabConfigured,
      defaultTarget,
      mode: colabConfigured ? 'prompt-route-hint' : 'unconfigured-local-fallback',
      persisted: true,
    },
    renderTarget: defaultTarget,
  }
}

export function normalizeCliRunEntry(raw = {}, { defaults = {}, isNew = false } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('cli run entry must be a JSON object')
  }
  const id = typeof raw.id === 'string' ? raw.id.trim() : ''
  if (!SAFE_ID_RE.test(id)) {
    throw new Error('invalid or missing cli run id (must match /^[A-Za-z0-9][A-Za-z0-9._:-]{0,119}$/)')
  }

  const out = { id }

  if (raw.status !== undefined) {
    const status = String(raw.status).trim()
    if (!ALLOWED_CLI_RUN_STATUSES.has(status)) {
      throw new Error(`invalid status: ${status}`)
    }
    out.status = status
  } else if (isNew) {
    out.status = 'running'
  }

  if (raw.command !== undefined) out.command = sanitizeString(raw.command, 64)
  if (raw.stage !== undefined) out.stage = sanitizeString(raw.stage, 120)
  if (raw.topic !== undefined) out.topic = sanitizeString(raw.topic, 160)
  if (raw.outPath !== undefined) out.outPath = sanitizeString(raw.outPath, 300)

  if (raw.percent !== undefined) {
    const n = Number(raw.percent)
    if (!Number.isFinite(n)) throw new Error('percent must be a finite number')
    out.percent = Math.max(0, Math.min(100, Math.round(n)))
  }

  if (raw.pid !== undefined) {
    const pidNum = Number(raw.pid)
    if (!Number.isInteger(pidNum) || pidNum <= 0) {
      throw new Error('pid must be a positive integer')
    }
    out.pid = pidNum
  } else if (defaults.pid !== undefined) {
    out.pid = defaults.pid
  }

  if (raw.artTextHint !== undefined) {
    out.artTextHint = Boolean(raw.artTextHint)
  } else if (isNew) {
    out.artTextHint = Boolean(defaults.artTextHint)
  }

  if (raw.colabRenderHint !== undefined) {
    out.colabRenderHint = Boolean(raw.colabRenderHint)
  } else if (isNew) {
    out.colabRenderHint = Boolean(defaults.colabRenderHint)
  }

  if (raw.renderTarget !== undefined) {
    const target = String(raw.renderTarget).trim().toLowerCase()
    if (!ALLOWED_RENDER_TARGETS.has(target)) {
      throw new Error(`invalid renderTarget: ${target} (allowed: local, colab)`)
    }
    out.renderTarget = target
  } else if (isNew) {
    const defTarget = String(defaults.renderTarget || 'local').toLowerCase()
    out.renderTarget = ALLOWED_RENDER_TARGETS.has(defTarget) ? defTarget : 'local'
  }

  if (raw.usedPresets !== undefined) {
    out.usedPresets = sanitizeStringArray(raw.usedPresets)
  } else if (isNew) {
    out.usedPresets = []
  }

  if (raw.usedTransitions !== undefined) {
    out.usedTransitions = sanitizeStringArray(raw.usedTransitions)
  } else if (isNew) {
    out.usedTransitions = []
  }

  if (raw.antiPptGate !== undefined) {
    out.antiPptGate = sanitizeAntiPptGate(raw.antiPptGate)
  } else if (isNew) {
    out.antiPptGate = { status: 'unverified', passed: null, score: null, violations: [], warnings: [] }
  }

  if (raw.tasteGate !== undefined) {
    out.tasteGate = sanitizeTasteGate(raw.tasteGate)
  } else if (isNew) {
    out.tasteGate = { status: 'unverified', passed: null, score: null, violations: [], warnings: [] }
  }

  if (raw.stageTelemetry !== undefined) {
    out.stageTelemetry = sanitizeStageTelemetry(raw.stageTelemetry)
  }

  if (raw.jobState !== undefined) {
    out.jobState = sanitizeJobState(raw.jobState)
  } else if (isNew) {
    out.jobState = 'unverified'
  }

  if (raw.manifestStatus !== undefined) {
    out.manifestStatus = sanitizeManifestStatus(raw.manifestStatus)
  } else if (isNew) {
    out.manifestStatus = 'unverified'
  }

  if (raw.paceSummary !== undefined) {
    out.paceSummary = sanitizePaceSummary(raw.paceSummary)
  } else if (isNew) {
    out.paceSummary = null
  }

  if (typeof raw.renderedMp4 === 'string' && raw.renderedMp4.trim() && !raw.renderedMp4.includes('\0')) {
    out.renderedMp4 = raw.renderedMp4.trim().slice(0, 512)
  }

  if (raw.mp4Bytes !== undefined && raw.mp4Bytes !== null) {
    const nb = Number(raw.mp4Bytes)
    if (Number.isFinite(nb) && nb >= 0) {
      out.mp4Bytes = Math.floor(nb)
    }
  }

  return out
}

export function sanitizeStageTelemetry(raw) {
  if (raw === null || raw === undefined) return null
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('stageTelemetry must be a JSON object')
  }
  const fin = (v, lo, hi, round = null) => {
    const n = Number(v)
    if (!Number.isFinite(n)) return null
    const c = n < lo ? lo : (n > hi ? hi : n)
    return round === null ? c : Number(c.toFixed(round))
  }
  const sampledFrames = fin(raw.sampledFrames, 0, 100000, 0)
  const staticFrameRatio = fin(raw.staticFrameRatio, 0, 1, 4)
  const cameraDeltaAvg = fin(raw.cameraDeltaAvg, 0, 100000, 3)
  const heroPathArcLen = fin(raw.heroPathArcLen, 0, 1000000, 3)
  const maskTransitionsObserved = fin(raw.maskTransitionsObserved, 0, 10000, 0)
  if (
    sampledFrames === null &&
    staticFrameRatio === null &&
    cameraDeltaAvg === null &&
    heroPathArcLen === null &&
    maskTransitionsObserved === null
  ) {
    return null
  }
  return {
    sampledFrames,
    staticFrameRatio,
    cameraDeltaAvg,
    heroPathArcLen,
    maskTransitionsObserved,
  }
}

function sanitizeAntiPptGate(raw) {
  if (raw === null) {
    return { status: 'unverified', passed: null, score: null, violations: [], warnings: [] }
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('antiPptGate must be a JSON object')
  }
  const rawStatus = typeof raw.status === 'string' ? raw.status.trim().toLowerCase() : ''
  if (rawStatus === 'unverified' || (raw.passed === null && rawStatus !== 'passed' && rawStatus !== 'failed')) {
    return { status: 'unverified', passed: null, score: null, violations: [], warnings: [] }
  }
  const passed = raw.passed === true
  const rawScore = Number(raw.score)
  const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : null
  const cleanMsgList = (arr) => {
    if (!Array.isArray(arr)) return []
    const res = []
    for (const item of arr) {
      if (typeof item !== 'string') continue
      const s = item.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200)
      if (!s) continue
      res.push(s)
      if (res.length >= 20) break
    }
    return res
  }
  return {
    status: passed ? 'passed' : 'failed',
    passed,
    score,
    violations: cleanMsgList(raw.violations),
    warnings: cleanMsgList(raw.warnings),
  }
}

export async function readCliRuns(dataRoot) {
  const { file } = resolveCliRunsFile(dataRoot)
  if (!existsSync(file)) return []
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function upsertCliRunSync(dataRoot, entry, { defaults = {} } = {}) {
  const { root, file } = resolveCliRunsFile(dataRoot)
  if (!existsSync(root)) mkdirSync(root, { recursive: true })
  let list = []
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    if (Array.isArray(parsed)) list = parsed
  } catch {}
  const idx = list.findIndex(x => x && x.id === entry?.id)
  const isNew = idx < 0
  const normalized = normalizeCliRunEntry(entry, { defaults, isNew })
  const now = new Date().toISOString()
  let saved
  if (idx >= 0) {
    saved = { ...list[idx], ...normalized, updatedAt: now }
    list[idx] = saved
  } else {
    saved = { ...normalized, startedAt: now, updatedAt: now }
    list.unshift(saved)
  }
  const tmpFile = `${file}.${process.pid}.${Date.now()}.tmp`
  try {
    writeFileSync(tmpFile, JSON.stringify(list.slice(0, MAX_CLI_RUNS), null, 2), 'utf8')
    renameSync(tmpFile, file)
  } catch (err) {
    try { rmSync(tmpFile, { force: true }) } catch {}
    throw err
  }
  return saved
}

export async function upsertCliRun(dataRoot, entry, { defaults = {} } = {}) {
  const { root, file } = resolveCliRunsFile(dataRoot)
  await mkdir(root, { recursive: true })
  let list = []
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8'))
    if (Array.isArray(parsed)) list = parsed
  } catch {}
  const idx = list.findIndex(x => x && x.id === entry?.id)
  const isNew = idx < 0
  const normalized = normalizeCliRunEntry(entry, { defaults, isNew })
  const now = new Date().toISOString()
  let saved
  if (idx >= 0) {
    saved = { ...list[idx], ...normalized, updatedAt: now }
    list[idx] = saved
  } else {
    saved = { ...normalized, startedAt: now, updatedAt: now }
    list.unshift(saved)
  }
  const tmpFile = `${file}.${process.pid}.${Date.now()}.tmp`
  try {
    await writeFile(tmpFile, JSON.stringify(list.slice(0, MAX_CLI_RUNS), null, 2), 'utf8')
    await rename(tmpFile, file)
  } catch (err) {
    try { await rm(tmpFile, { force: true }) } catch {}
    throw err
  }
  return saved
}

export function sanitizeTasteGate(raw) {
  const unverified = () => ({ status: 'unverified', passed: null, score: null, violations: [], warnings: [] })
  if (raw === null || raw === undefined) {
    return unverified()
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('tasteGate must be a JSON object')
  }
  const rawStatus = typeof raw.status === 'string' ? raw.status.trim().toLowerCase() : ''
  if (rawStatus === 'unverified') {
    return unverified()
  }
  const hasExplicitPassed = typeof raw.passed === 'boolean'
  const rawScore = Number(raw.score)
  const hasScore = raw.score !== null && raw.score !== undefined && raw.score !== '' && Number.isFinite(rawScore)
  if (!hasExplicitPassed && rawStatus !== 'passed' && rawStatus !== 'failed') {
    return unverified()
  }
  if (!hasScore && !hasExplicitPassed) {
    return unverified()
  }
  const cleanMsgList = (arr) => {
    if (!Array.isArray(arr)) return []
    const res = []
    for (const item of arr) {
      if (typeof item !== 'string') continue
      const s = item.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200)
      if (!s) continue
      res.push(s)
      if (res.length >= 20) break
    }
    return res
  }
  const score = hasScore ? Math.max(0, Math.min(100, Math.round(rawScore))) : null
  const passed = hasExplicitPassed ? raw.passed : rawStatus === 'passed'
  const violations = cleanMsgList(raw.violations)
  const warnings = cleanMsgList(raw.warnings)
  // Honest guard: never report passed=true when score is missing or violations exist
  const finalPassed = passed && violations.length === 0 && (score === null || score >= 60)
  return {
    status: finalPassed ? 'passed' : 'failed',
    passed: finalPassed,
    score,
    violations,
    warnings,
  }
}

const JOB_STATE_WHITELIST = new Set([
  'CREATED', 'STAGING', 'SAMPLING', 'GATE_PASSED', 'CAPTURE_READY',
  'RENDERING', 'VERIFYING', 'COMMITTED', 'FAILED', 'INTERRUPTED',
])
const MANIFEST_STATUS_WHITELIST = new Set(['COMMITTED', 'PENDING', 'STALE', 'INVALID', 'unverified'])
const PACE_VERDICT_WHITELIST = new Set(['BALANCED', 'DRAGGING', 'FRANTIC', 'FLAT', 'UNSCORED'])

export function sanitizeJobState(raw) {
  if (typeof raw !== 'string') return 'unverified'
  const s = raw.trim().toUpperCase()
  return JOB_STATE_WHITELIST.has(s) ? s : 'unverified'
}

export function sanitizeManifestStatus(raw) {
  if (typeof raw !== 'string') return 'unverified'
  const trimmed = raw.trim()
  if (trimmed.toLowerCase() === 'unverified') return 'unverified'
  const upper = trimmed.toUpperCase()
  return MANIFEST_STATUS_WHITELIST.has(upper) ? upper : 'unverified'
}

function sanitizePaceWindow(w) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null
  const startSec = Number(w.startSec)
  const endSec = Number(w.endSec)
  const avgEnergy = Number(w.avgEnergy)
  if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec < startSec) return null
  return {
    startSec: Number(Math.max(0, startSec).toFixed(3)),
    endSec: Number(Math.max(0, endSec).toFixed(3)),
    avgEnergy: Number.isFinite(avgEnergy) ? Number(Math.min(1, Math.max(0, avgEnergy)).toFixed(3)) : 0,
  }
}

export function sanitizePaceSummary(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const cutCountRaw = Number(raw.cutCount)
  const cutDensityRaw = Number(raw.cutDensityPerMin)
  const verdictRaw = typeof raw.verdict === 'string' ? raw.verdict.trim().toUpperCase() : 'UNSCORED'
  const rawCurve = Array.isArray(raw.energyCurve) ? raw.energyCurve.slice(0, 64) : []
  const energyCurve = []
  for (const pt of rawCurve) {
    const win = sanitizePaceWindow(pt)
    if (win) energyCurve.push(win)
  }
  return {
    cutCount: Number.isFinite(cutCountRaw) && cutCountRaw >= 0 ? Math.round(cutCountRaw) : 0,
    cutDensityPerMin: Number.isFinite(cutDensityRaw) && cutDensityRaw >= 0 ? Number(cutDensityRaw.toFixed(3)) : 0,
    verdict: PACE_VERDICT_WHITELIST.has(verdictRaw) ? verdictRaw : 'UNSCORED',
    energyCurve,
    quietestWindow: sanitizePaceWindow(raw.quietestWindow),
    busiestWindow: sanitizePaceWindow(raw.busiestWindow),
  }
}
