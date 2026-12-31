/**
 * Generated-artifact topology gate + shot-table contract
 * (Round 101, capability direction; mechanism absorbed from the
 * nano-code2video engineering discipline archived 2026-12-31 —
 * independently implemented, no external code copied).
 *
 * Two pre-render constraints, checked before money is spent:
 *  1. auditArtifactTopology: a one-shot generated film ships as a
 *     flat 1-4 file deliverable (depth <= 1) behind one render
 *     entry; scratch/preview/frame dumps, vendored engines, docs,
 *     lockfiles and config layers are loud violations, not cleanup
 *     chores after the fact. "What the render entry does not read
 *     does not exist" — unreferenced files are named.
 *  2. compileShotTable: director shots compile to ONE table
 *     (t0/t1/frames/camera/palette/subtitle/cue per row). Parallel
 *     arrays and per-act script copies are rejected; rows must tile
 *     the timeline with no gaps/overlaps. The table digest binds
 *     the exact rows so downstream manifests cannot drift.
 *
 * Pure and deterministic: no fs, no network, no clock. Callers pass
 * the file listing / shot list they already hold.
 */
import { createHash } from 'node:crypto'

const SCRATCH_RE = /(^|\/)(tmp|temp|scratch|preview|previews|frames?|dumps?|debug|contact[-_]?sheet|thumbs?|cache)(\/|$)|(^|\/)[^/]*\.(tmp|log|bak)$/i
const VENDOR_RE = /(^|\/)(node_modules|vendor|third[-_]?party)(\/|$)/i
const DOCS_RE = /(^|\/)(readme|changelog|contributing|license[^/]*|[^/]+\.md)$/i
const LOCK_RE = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|requirements\.txt|Pipfile\.lock|poetry\.lock)$/i
const CONFIG_RE = /(^|\/)(config|settings|options)\.(json|ya?ml|toml|ini)$/i

function normPath(p) {
  return String(p ?? '').replace(/\\/g, '/').replace(/^\.\//, '').trim()
}
function depthOf(p) {
  const parts = p.split('/').filter(Boolean)
  return Math.max(0, parts.length - 1)
}

/**
 * Audit a generated-film deliverable listing.
 * files: [{ path, bytes?, role? }] — role 'driver'|'scene'|'asset'|'entry'
 * opts: { entry = 'render.sh', maxFiles = 4, maxDepth = 1,
 *         referenced = null (paths the entry reads; null = skip),
 *         allowAssetsDir = true (assets/ driver files exempt from
 *         count/depth, per the byte-identical driver exception) }
 * Returns { ok, violations: [{code, path?, detail}], fileCount,
 *           countedFiles, totalBytes } — ok only when zero violations.
 */
export function auditArtifactTopology(files = [], opts = {}) {
  const entry = normPath(opts.entry || 'render.sh')
  const maxFiles = Number.isInteger(opts.maxFiles) ? opts.maxFiles : 4
  const maxDepth = Number.isInteger(opts.maxDepth) ? opts.maxDepth : 1
  const allowAssetsDir = opts.allowAssetsDir !== false
  const rows = (Array.isArray(files) ? files : [])
    .map((f) => ({ path: normPath(f?.path ?? f), bytes: Number(f?.bytes) || 0,
      role: f?.role || null }))
    .filter((f) => f.path)
  const violations = []
  if (!rows.length) violations.push({ code: 'TOPOLOGY_EMPTY_DELIVERABLE' })
  const seen = new Set()
  for (const f of rows) {
    if (seen.has(f.path)) violations.push({ code: 'TOPOLOGY_DUPLICATE_PATH', path: f.path })
    seen.add(f.path)
    if (f.path.startsWith('/') || f.path.split('/').includes('..')) {
      violations.push({ code: 'TOPOLOGY_PATH_ESCAPES_ROOT', path: f.path })
    }
    const inAssets = allowAssetsDir && f.path.startsWith('assets/')
    if (SCRATCH_RE.test(f.path)) violations.push({ code: 'TOPOLOGY_SCRATCH_RESIDUE', path: f.path })
    if (VENDOR_RE.test(f.path)) violations.push({ code: 'TOPOLOGY_VENDORED_ENGINE', path: f.path })
    if (!inAssets && DOCS_RE.test(f.path)) violations.push({ code: 'TOPOLOGY_DOCS_IN_DELIVERABLE', path: f.path })
    if (LOCK_RE.test(f.path)) violations.push({ code: 'TOPOLOGY_LOCKFILE_IN_DELIVERABLE', path: f.path })
    if (!inAssets && CONFIG_RE.test(f.path)) violations.push({ code: 'TOPOLOGY_CONFIG_LAYER', path: f.path })
    if (!inAssets && depthOf(f.path) > maxDepth) {
      violations.push({ code: 'TOPOLOGY_DEPTH_EXCEEDED', path: f.path,
        detail: `depth ${depthOf(f.path)} > ${maxDepth}` })
    }
  }
  const counted = rows.filter((f) => !(allowAssetsDir && f.path.startsWith('assets/')))
  if (counted.length > maxFiles) {
    violations.push({ code: 'TOPOLOGY_TOO_MANY_FILES',
      detail: `${counted.length} counted files > ${maxFiles} (flat 1-${maxFiles} deliverable)` })
  }
  if (rows.length && !seen.has(entry)) {
    violations.push({ code: 'TOPOLOGY_ENTRY_MISSING', path: entry,
      detail: 'single render entry must ship with the deliverable' })
  }
  // driver/scene separation: when roles are declared, exactly the
  // entry/driver may not also be the scene (look-dev edits must not
  // force re-reading the driver).
  const drivers = rows.filter((f) => f.role === 'driver' || f.path === entry)
  const scenes = rows.filter((f) => f.role === 'scene')
  if (scenes.some((s) => drivers.some((d) => d.path === s.path))) {
    violations.push({ code: 'TOPOLOGY_DRIVER_SCENE_MERGED',
      detail: 'scene file is also the driver/entry; split driver from scene' })
  }
  if (Array.isArray(opts.referenced)) {
    const ref = new Set(opts.referenced.map(normPath))
    ref.add(entry)
    for (const f of counted) {
      if (!ref.has(f.path)) {
        violations.push({ code: 'TOPOLOGY_UNREFERENCED_FILE', path: f.path,
          detail: 'render entry does not read it; it does not exist' })
      }
    }
  }
  return { ok: violations.length === 0, violations,
    fileCount: rows.length, countedFiles: counted.length,
    totalBytes: rows.reduce((a, f) => a + f.bytes, 0),
    entry, maxFiles, maxDepth }
}

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  const keys = Object.keys(value).sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`
}

const PARALLEL_ARRAY_KEYS = ['cameras', 'palettes', 'subtitles', 'cues', 'transitions',
  'durations', 'starts', 'ends', 'shotIds']

/**
 * Compile director shots into one shot table.
 * input: { shots: [{ id?, t0, t1, camera?, palette?, subtitle?,
 *          cue?, act? }], fps = 30, durationSec = null }
 * Rows must tile [first t0, last t1] contiguously (epsilon 1e-6);
 * gaps/overlaps/non-positive spans are loud errors, never repaired.
 * Parallel top-level arrays are rejected: one table, no side lists.
 * Returns { ok, errors, rows, shotCount, durationSec, totalFrames,
 *           digest } — digest over canonical rows (null when !ok).
 */
export function compileShotTable(input = {}) {
  const errors = []
  const src = input && typeof input === 'object' ? input : {}
  for (const k of PARALLEL_ARRAY_KEYS) {
    if (Array.isArray(src[k])) {
      errors.push({ code: 'SHOT_TABLE_PARALLEL_ARRAY', field: k,
        detail: 'one SHOTS table only; fold per-shot fields into rows' })
    }
  }
  const fps = Number(src.fps ?? 30)
  if (!Number.isFinite(fps) || fps <= 0) {
    errors.push({ code: 'SHOT_TABLE_INVALID_FPS', detail: `fps must be > 0 (got ${src.fps})` })
  }
  const shots = Array.isArray(src.shots) ? src.shots : []
  if (!shots.length) errors.push({ code: 'SHOT_TABLE_EMPTY' })
  const rows = []
  const ids = new Set()
  shots.forEach((s, i) => {
    const t0 = Number(s?.t0), t1 = Number(s?.t1)
    const id = String(s?.id ?? `shot-${i + 1}`)
    if (ids.has(id)) errors.push({ code: 'SHOT_TABLE_DUPLICATE_ID', shotId: id })
    ids.add(id)
    if (!Number.isFinite(t0) || !Number.isFinite(t1) || t1 <= t0) {
      errors.push({ code: 'SHOT_TABLE_INVALID_SPAN', shotId: id,
        detail: `need finite t1 > t0 (got ${s?.t0}..${s?.t1})` })
      return
    }
    if (rows.length) {
      const prevEnd = rows[rows.length - 1].t1
      if (Math.abs(t0 - prevEnd) > 1e-6) {
        errors.push({ code: t0 > prevEnd ? 'SHOT_TABLE_GAP' : 'SHOT_TABLE_OVERLAP',
          shotId: id, detail: `t0 ${t0} != previous t1 ${prevEnd}` })
      }
    }
    rows.push({ index: i, id, act: s?.act ?? null, t0, t1,
      durationSec: t1 - t0,
      frames: Number.isFinite(fps) && fps > 0 ? Math.round((t1 - t0) * fps) : null,
      camera: s?.camera ?? null, palette: s?.palette ?? null,
      subtitle: s?.subtitle ?? null, cue: s?.cue ?? null })
  })
  const durationSec = rows.length ? rows[rows.length - 1].t1 - rows[0].t0 : 0
  if (src.durationSec !== undefined && src.durationSec !== null
      && Math.abs(Number(src.durationSec) - durationSec) > 1e-6) {
    errors.push({ code: 'SHOT_TABLE_DURATION_MISMATCH',
      detail: `declared ${src.durationSec}s != table span ${durationSec}s` })
  }
  const ok = errors.length === 0
  return { ok, errors, rows: ok ? rows : [],
    shotCount: rows.length, durationSec,
    totalFrames: ok ? rows.reduce((a, r) => a + (r.frames || 0), 0) : null,
    fps: Number.isFinite(fps) ? fps : null,
    digest: ok ? createHash('sha256').update(canonical(rows)).digest('hex') : null }
}

/**
 * Round 103: derive the shot table from a director plan by default.
 * Director shots carry startFrame/endFrameExclusive (fps in
 * rendererContract), startSec/endSec, explicit t0/t1, or a bare
 * durationSec sequence; all fold into the one table. A shot whose
 * timing cannot be derived is a loud named error, never guessed.
 */
export function shotTableFromDirectorPlan(plan = {}, opts = {}) {
  const src = plan && typeof plan === 'object' ? plan : {}
  if (src.shotTable && (Array.isArray(src.shotTable.rows) || Array.isArray(src.shotTable.shots))) {
    return Array.isArray(src.shotTable.rows) && src.shotTable.rows.length
      ? compileShotTable({ shots: src.shotTable.rows, fps: src.shotTable.fps ?? opts.fps ?? 30 })
      : compileShotTable(src.shotTable)
  }
  const fps = Number(opts.fps ?? src.rendererContract?.fps ?? src.fps ?? 30)
  const shots = Array.isArray(src.shots) ? src.shots : []
  const errors = []
  let cursor = 0
  const rows = shots.map((s, i) => {
    const id = String(s?.id ?? `shot-${i + 1}`)
    let t0 = Number(s?.t0), t1 = Number(s?.t1)
    if (!Number.isFinite(t0) || !Number.isFinite(t1)) {
      if (Number.isFinite(Number(s?.startFrame)) && Number.isFinite(Number(s?.endFrameExclusive))
          && Number.isFinite(fps) && fps > 0) {
        t0 = Number(s.startFrame) / fps; t1 = Number(s.endFrameExclusive) / fps
      } else if (Number.isFinite(Number(s?.startSec)) && Number.isFinite(Number(s?.endSec))) {
        t0 = Number(s.startSec); t1 = Number(s.endSec)
      } else if (Number.isFinite(Number(s?.durationSec)) && Number(s.durationSec) > 0) {
        t0 = cursor; t1 = cursor + Number(s.durationSec)
      } else {
        errors.push({ code: 'SHOT_TABLE_TIMING_UNDERIVABLE', shotId: id,
          detail: 'need t0/t1, startFrame/endFrameExclusive, startSec/endSec, or durationSec' })
        t0 = cursor; t1 = cursor
      }
    }
    cursor = t1
    return { id, act: s?.act ?? null, t0, t1,
      camera: s?.camera ?? s?.cameraMove ?? null,
      palette: s?.palette ?? s?.visualGrammar?.paletteRole ?? null,
      subtitle: s?.subtitle ?? null,
      cue: s?.cue ?? s?.transition ?? null }
  })
  if (errors.length) {
    return { ok: false, errors, rows: [], shotCount: rows.length,
      durationSec: 0, totalFrames: null, fps: Number.isFinite(fps) ? fps : null, digest: null }
  }
  return compileShotTable({ shots: rows, fps,
    durationSec: src.durationSec ?? src.rendererContract?.durationSec ?? null })
}

/**
 * Round 103: topology audit over a render job's result file listing.
 * The main artifact is the entry; sibling result files (result.files,
 * thumbnail) are listed relative to it. A job with no result artifact
 * is a loud named violation, not a silent pass. Pure: callers attach
 * bytes when they have them.
 */
export function auditJobResultTopology(job = {}, opts = {}) {
  const result = job?.result && typeof job.result === 'object' ? job.result : {}
  const artifactPath = result.artifactPath || job?.artifactPath || null
  if (!artifactPath) {
    return { ok: false, jobId: job?.jobId || job?.id || null,
      violations: [{ code: 'TOPOLOGY_RESULT_ARTIFACT_MISSING',
        detail: 'job has no result artifact to audit' }],
      files: [], fileCount: 0, countedFiles: 0, totalBytes: 0 }
  }
  const base = (p) => normPath(p).split('/').filter(Boolean).pop() || normPath(p)
  const dirOf = (p) => normPath(p).split('/').slice(0, -1).join('/')
  const entry = base(artifactPath)
  const artifactDir = dirOf(artifactPath)
  const rel = (p) => {
    const n = normPath(p)
    return artifactDir && n.startsWith(artifactDir + '/') ? n.slice(artifactDir.length + 1) : base(n)
  }
  const files = [{ path: entry, bytes: Number(result.artifactBytes ?? job?.artifactBytes) || 0, role: 'entry' }]
  const extra = []
  if (Array.isArray(result.files)) extra.push(...result.files)
  if (result.thumbnailPath) extra.push({ path: result.thumbnailPath, bytes: result.thumbnailBytes })
  // Round 109: effectcraft results nest the first frame at
  // result.thumbnail.thumbnailPath; register it too, or the
  // thumbnail file in the artifact dir reads as unregistered
  // residue and the download/thumbnail gate denies clean jobs.
  if (result.thumbnail?.thumbnailPath) {
    extra.push({ path: result.thumbnail.thumbnailPath,
      bytes: result.thumbnail.bytes })
  }
  if (job?.thumbnailPath) extra.push({ path: job.thumbnailPath })
  const outsideDir = []
  for (const f of extra) {
    const raw = normPath(f?.path ?? f)
    const p = rel(raw)
    if (p && p !== entry) {
      files.push({ path: p, bytes: Number(f?.bytes) || 0, role: f?.role || null })
      // A registered file outside the artifact dir cannot be
      // reconciled against that dir's listing; name it, don't
      // report it missing.
      if (artifactDir && raw !== p && !raw.startsWith(artifactDir + '/')) outsideDir.push(p)
    }
  }
  const audit = auditArtifactTopology(files, { entry,
    maxFiles: opts.maxFiles, maxDepth: opts.maxDepth,
    referenced: files.map((f) => f.path) })
  // Round 104: reconcile the registered listing against the actual
  // artifact-dir contents the caller scanned. A file on disk that
  // the job never registered (scratch residue, partial render,
  // sidecar nobody declared) and a registered file missing on
  // disk are both loud named violations, never silent drift.
  let reconciliation = { scanned: false, actualFileCount: null,
    unregistered: [], missing: [], outsideDir }
  const violations = [...audit.violations]
  if (opts.scanError) {
    violations.push({ code: 'TOPOLOGY_ARTIFACT_DIR_UNREADABLE',
      detail: String(opts.scanError) })
    reconciliation = { ...reconciliation, scanned: false, scanError: String(opts.scanError) }
  } else if (Array.isArray(opts.actualFiles)) {
    const actual = [...new Set(opts.actualFiles.map((f) => normPath(f?.path ?? f)).filter(Boolean))]
    const registered = new Set(files.map((f) => f.path))
    const unregistered = actual.filter((p) => !registered.has(p)).sort()
    const missing = files.map((f) => f.path)
      .filter((p) => !actual.includes(p) && !outsideDir.includes(p)).sort()
    for (const p of unregistered) {
      violations.push({ code: 'TOPOLOGY_UNREGISTERED_FILE', path: p,
        detail: 'on disk in the artifact dir but not registered in the job result' })
    }
    for (const p of missing) {
      violations.push({ code: 'TOPOLOGY_REGISTERED_FILE_MISSING', path: p,
        detail: 'registered in the job result but not on disk in the artifact dir' })
    }
    reconciliation = { scanned: true, actualFileCount: actual.length,
      unregistered, missing, outsideDir }
  }
  return { ...audit, ok: violations.length === 0, violations,
    jobId: job?.jobId || job?.id || null, entry, files, reconciliation }
}
