// v81 thinking-flow toggle (handwritten plan P0): think before making.
// The validator never silently passes: missing checklist items are named,
// so a divergent/math-only plan fails loudly instead of shipping PPT-slop.
export const ANIMATION_PRINCIPLES_12 = [
  'squash-and-stretch', 'anticipation', 'staging', 'straight-ahead-vs-pose-to-pose',
  'follow-through-overlap', 'slow-in-slow-out', 'arcs', 'secondary-action',
  'timing', 'exaggeration', 'solid-drawing', 'appeal',
]
export const RULE_OF_SIX = ['emotion', 'story', 'rhythm', 'eye-trace', 'screen-plane', 'spatial-continuity']

export function defaultThinkingFlow() {
  return {
    enabled: true,
    steps: ['research-references', 'music-emotion', 'storyboard', 'principles-check', 'reuse-presets-first', 'make', 'review-against-plan'],
    requirePrinciples: true,
    requireRuleOfSix: true,
    antiPpt: true,          // plain slides may appear, never the whole video
    maxPlainSlideRatio: 0.3,
    reusePresetsFirst: true, // weak freehand animation loses to plugin presets
    proactiveExternalTools: true,
  }
}

export function validateThinkingPlan(plan = {}, flow = defaultThinkingFlow()) {
  if (!flow.enabled) return { ok: true, status: 'disabled', missing: [], warnings: ['thinking-flow toggle is off'] }
  const missing = []
  const warnings = []
  if (!plan.references?.length) missing.push('references: search references/aesthetics before making')
  if (!plan.musicEmotion) missing.push('musicEmotion: analyze emotion/structure, not only BPM')
  if (!plan.storyboard?.length) missing.push('storyboard: shots planned before rendering')
  if (flow.requirePrinciples) {
    const used = new Set(plan.principles || [])
    const absent = ANIMATION_PRINCIPLES_12.filter(p => !used.has(p))
    if (absent.length) missing.push(`animationPrinciples missing: ${absent.join(', ')}`)
  }
  if (flow.requireRuleOfSix) {
    const used = new Set(plan.ruleOfSix || [])
    const absent = RULE_OF_SIX.filter(p => !used.has(p))
    if (absent.length) missing.push(`ruleOfSix missing: ${absent.join(', ')}`)
  }
  if (flow.antiPpt && typeof plan.plainSlideRatio === 'number' && plan.plainSlideRatio > flow.maxPlainSlideRatio) {
    missing.push(`antiPpt: plainSlideRatio ${plan.plainSlideRatio} > ${flow.maxPlainSlideRatio}`)
  }
  if (flow.reusePresetsFirst && !plan.reusedPresets?.length && !plan.freehandJustification) {
    missing.push('reusePresetsFirst: reuse plugin presets or justify freehand animation')
  }
  if (flow.proactiveExternalTools && plan.needsExternalTool && !plan.externalTool) {
    missing.push('proactiveExternalTools: name the external tool (AE-style/Blender/Colab) instead of skipping it')
  }
  if (plan.mathOnly) warnings.push('plan reads math-only; add emotion/story/rhythm reasoning')
  return { ok: missing.length === 0, status: missing.length ? 'incomplete' : 'ready', missing, warnings, steps: flow.steps }
}

// --- Backend gate (GPT round 2026-12-30): validation is not authorization.
// A persistent, hash-bound state machine decides whether rendering may
// start; disabling the flow never implicitly approves, and only an
// explicit, expiring user waiver can bypass an incomplete plan.
import { createHash } from 'node:crypto'
import { compileShotTable, shotTableFromDirectorPlan } from './artifact-topology-gate.js'

// Round 102: shot-table digest binding for thinking manifests.
// The digest binds the exact shot rows (t0/t1/camera/palette/
// subtitle/cue) so an approved plan cannot drift from the table
// the renderer consumes; a changed table is a loud mismatch,
// never a silent re-approval.
export function bindShotTableToManifest(manifest = {}, shotInput = {}) {
  // Round 103: a pre-compiled failure keeps its named errors.
  if (shotInput?.ok === false && Array.isArray(shotInput.errors)) {
    return { ok: false, code: 'shot-table-invalid', errors: shotInput.errors }
  }
  const compiled = Array.isArray(shotInput?.rows) && shotInput.rows.length
    ? compileShotTable({ shots: shotInput.rows, fps: shotInput.fps ?? 30 })
    : compileShotTable(shotInput)
  if (!compiled.ok) return { ok: false, code: 'shot-table-invalid', errors: compiled.errors }
  if (shotInput?.digest && shotInput.digest !== compiled.digest) {
    return { ok: false, code: 'shot-table-digest-mismatch',
      claimed: shotInput.digest, computed: compiled.digest }
  }
  return { ok: true, manifest: { ...manifest, shotTable: {
    digest: compiled.digest, shotCount: compiled.shotCount,
    durationSec: compiled.durationSec, totalFrames: compiled.totalFrames,
    fps: compiled.fps } } }
}
export function verifyShotTableBinding(manifest = {}, shotInput = {}) {
  const bound = manifest?.shotTable?.digest
  if (!bound) return { ok: false, code: 'shot-table-not-bound' }
  const rebound = bindShotTableToManifest({}, shotInput)
  if (!rebound.ok) return rebound
  if (rebound.manifest.shotTable.digest !== bound) {
    return { ok: false, code: 'shot-table-digest-mismatch',
      bound, computed: rebound.manifest.shotTable.digest }
  }
  return { ok: true, shotTable: rebound.manifest.shotTable }
}

const canonical = (v) => {
  if (Array.isArray(v)) return v.map(canonical)
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])]))
  }
  return v
}
export const hashThinkingInputs = (inputs = {}) =>
  createHash('sha256').update(JSON.stringify(canonical(inputs))).digest('hex')

const TRANSITIONS = {
  draft: ['planning', 'rejected'],
  planning: ['review_required', 'rejected'],
  review_required: ['approved', 'rejected', 'planning'],
  approved: ['rendering', 'stale'],
  rendering: ['completed', 'failed'],
  failed: ['planning'],
  stale: ['planning'],
  rejected: ['draft'],
  completed: [],
}

export function createThinkingGate({ projectId = 'default', flow = defaultThinkingFlow(), now = () => Date.now() } = {}) {
  let state = 'draft'
  let revision = 0
  let plan = null
  let planHash = null
  let inputsHash = null
  let waiver = null
  let approvedAt = null
  let shotTableDigest = null
  const history = []
  const move = (to, reason = '') => {
    if (!TRANSITIONS[state].includes(to)) {
      return { ok: false, code: 'invalid-transition', from: state, to }
    }
    history.push({ from: state, to, at: now(), reason })
    state = to
    return { ok: true, state }
  }
  return {
    get state() { return state },
    get revision() { return revision },
    history,
    submitPlan(nextPlan = {}, inputs = {}) {
      if (state === 'draft' || state === 'stale' || state === 'failed' || state === 'rejected') {
        const r = move(state === 'rejected' ? 'draft' : 'planning', 'submit-plan')
        if (!r.ok) return r
        if (state === 'draft') move('planning', 'submit-plan')
      }
      plan = nextPlan
      // Round 102: compile the plan shot table (if any) at submit;
      // an invalid table makes the plan incomplete, digest is bound
      // into snapshot/authorizeRender for downstream manifests.
      shotTableDigest = null
      let shotTableErrors = null
      // Round 103: director-shaped shots (startFrame/endFrameExclusive)
      // derive the table by default instead of failing span checks.
      const shotInput = nextPlan.shotTable ?? (nextPlan.shots ? shotTableFromDirectorPlan(nextPlan) : null)
      if (shotInput) {
        const bound = bindShotTableToManifest({}, shotInput)
        if (bound.ok) shotTableDigest = bound.manifest.shotTable.digest
        else shotTableErrors = bound.errors ?? [{ code: bound.code }]
      }
      planHash = hashThinkingInputs({ plan: nextPlan, flow, shotTableDigest })
      inputsHash = hashThinkingInputs(inputs)
      revision += 1
      waiver = null
      approvedAt = null
      if (state === 'planning') move('review_required', 'plan-submitted')
      const validation = validateThinkingPlan(plan, flow)
      if (shotTableErrors) {
        validation.missing.push(`shotTable invalid: ${shotTableErrors.map(e => e.code).join(', ')}`)
        validation.ok = false
        if (validation.status === 'ready') validation.status = 'incomplete'
      }
      return { ok: true, state, revision, planHash, shotTableDigest, validation }
    },
    approve({ actor = 'user', waiver: w = null } = {}) {
      if (state !== 'review_required') return { ok: false, code: 'not-review-required', state }
      const validation = validateThinkingPlan(plan || {}, flow)
      if (!validation.ok || validation.status === 'disabled') {
        const validWaiver = w && w.actor === 'user' && w.reason &&
          w.planHash === planHash && Number(w.expiresAt) > now()
        if (!validWaiver) {
          return { ok: false, code: validation.status === 'disabled' ? 'disabled-no-implicit-approval' : 'plan-incomplete', validation }
        }
        waiver = { waiverId: w.waiverId || `waiver-${revision}`, actor: 'user', reason: w.reason, planHash, grantedAt: now(), expiresAt: Number(w.expiresAt) }
      }
      approvedAt = now()
      move('approved', waiver ? 'user-waiver' : 'plan-valid')
      return { ok: true, state, revision, planHash, waiver }
    },
    updateInputs(inputs = {}) {
      const next = hashThinkingInputs(inputs)
      if (state === 'approved' && inputsHash !== null && next !== inputsHash) {
        move('stale', 'inputs-changed')
        return { ok: true, state, stale: true }
      }
      inputsHash = next
      return { ok: true, state, stale: false }
    },
    authorizeRender(jobId, inputs = null) {
      if (state !== 'approved') return { ok: false, code: 'not-approved', state }
      if (inputs !== null && hashThinkingInputs(inputs) !== inputsHash) {
        move('stale', 'render-inputs-mismatch')
        return { ok: false, code: 'stale-inputs', state }
      }
      if (waiver && waiver.expiresAt <= now()) return { ok: false, code: 'waiver-expired', state }
      move('rendering', `job:${jobId}`)
      return { ok: true, jobId, projectId, revision, planHash, inputsHash, approvedAt, waiver, shotTableDigest }
    },
    finishRender(ok) {
      if (state !== 'rendering') return { ok: false, code: 'not-rendering', state }
      return move(ok ? 'completed' : 'failed', 'render-finished')
    },
    snapshot() {
      return { projectId, state, revision, planHash, inputsHash, waiver, approvedAt, flow, shotTableDigest }
    },
  }
}

// Manifest persistence: atomic JSON write with revision check, so approval
// survives restart and concurrent writers cannot silently overwrite.
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'

export async function saveThinkingManifest(dir, manifest, expectedRevision) {
  await mkdir(dir, { recursive: true })
  const file = join(dir, `${manifest.projectId}.thinking.json`)
  let current = null
  try { current = JSON.parse(await readFile(file, 'utf8')) } catch { /* first write */ }
  if (current && expectedRevision !== undefined && current.revision !== expectedRevision) {
    return { ok: false, code: 'revision-conflict', currentRevision: current.revision }
  }
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`
  await writeFile(tmp, JSON.stringify({ schemaVersion: 1, ...manifest }, null, 2))
  await rename(tmp, file)
  return { ok: true, file, revision: manifest.revision }
}

export async function loadThinkingManifest(dir, projectId) {
  try {
    const raw = JSON.parse(await readFile(join(dir, `${projectId}.thinking.json`), 'utf8'))
    if (raw.schemaVersion !== 1 || raw.projectId !== projectId) return { ok: false, code: 'schema-invalid' }
    return { ok: true, manifest: raw }
  } catch {
    return { ok: false, code: 'not-found' }
  }
}
