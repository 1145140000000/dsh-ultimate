/**
 * Director-plan execution fidelity (GPT Round 18, product backend).
 *
 * A declared feature is not a delivered feature until its execution can be
 * independently verified. This module closes the plan-to-render gap:
 *  1. compileEffectiveDirectorPlan: merge override layers in production
 *     order, then run hard-red-line validation on the FINAL effective plan
 *     (validating only the base plan lets late overrides bypass), and check
 *     every declared shot semantic against explicit renderer capabilities.
 *     Required + unsupported = reject before render. Optional + unsupported
 *     = explicit omission diagnostic, never a silent downgrade.
 *  2. verifyDirectorRealization: inspect the actual artifact (per-shot HTML
 *     sections + optional temporal samples). A renderer-supplied
 *     claimedSemantics list is ignored as evidence. Uninspectable artifact
 *     = not_evaluated, never verified.
 *  3. Semantic Realization Rate (SRR) with explicit denominator; optional
 *     semantics never inflate the required rate.
 *
 * Scope is existing semantics only (transition / visual-grammar mode /
 * layout zone / internal visual changes, plus explicitly declared
 * shot.semantics such as beat.ease / beat.morphScale). No new plan
 * vocabulary is introduced here.
 */
import { createHash } from 'node:crypto'
import { validateDirectorPlan } from './director.js'
import { shotTableFromDirectorPlan } from './artifact-topology-gate.js'

export const DIRECTOR_CONTRACT_VERSION = 1

export const KNOWN_TRANSITIONS = Object.freeze([
  'opacity-fade-in', 'scale-match-push', 'polarity-cut', 'spatial-pan-bridge',
  'cross-dissolve-breath', 'split-wipe-contrast', 'whip-pan-focus',
])

/** Semantics this contract knows how to demand evidence for. */
export const SEMANTIC_REGISTRY = Object.freeze({
  'shot.transition': { owner: 'renderer', evidence: 'per-shot transition marker in artifact section' },
  'shot.visualGrammar.mode': { owner: 'renderer', evidence: 'per-shot mode marker in artifact section' },
  'shot.infoHierarchy.layoutZone': { owner: 'renderer', evidence: 'per-shot layout-zone marker in artifact section' },
  'shot.visualChangePlan': { owner: 'renderer', evidence: 'time-varying animated property in shot section or temporal samples' },
  'beat.ease': { owner: 'renderer', evidence: 'easing function actually applied in shot section' },
  'beat.morphScale': { owner: 'renderer', evidence: 'animated scale transform reaching declared factor in shot section' },
})

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function isPlainObject(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const p = Object.getPrototypeOf(v)
  return p === Object.prototype || p === null
}

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  const keys = Object.keys(value).filter(k => !BLOCKED_KEYS.has(k)).sort()
  return `{${keys.map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`
}

export function hashDirectorArtifact(value) {
  const text = typeof value === 'string' ? value : canonical(value)
  return createHash('sha256').update(text).digest('hex')
}

/** Deep-merge one override layer; returns diagnostics for rejected values. */
function mergeLayer(target, source, path, diagnostics, depth = 0) {
  if (depth > 12) { diagnostics.push({ code: 'OVERRIDE_TOO_DEEP', path }); return }
  for (const key of Object.keys(source)) {
    const full = path ? `${path}.${key}` : key
    if (BLOCKED_KEYS.has(key)) { diagnostics.push({ code: 'OVERRIDE_BLOCKED_KEY', path: full }); continue }
    const val = source[key]
    if (typeof val === 'function' || typeof val === 'symbol' || typeof val === 'bigint') {
      diagnostics.push({ code: 'OVERRIDE_NON_DATA_VALUE', path: full }); continue
    }
    if (typeof val === 'number' && !Number.isFinite(val)) {
      diagnostics.push({ code: 'OVERRIDE_NON_FINITE', path: full }); continue
    }
    if (isPlainObject(val) && isPlainObject(target[key])) {
      mergeLayer(target[key], val, full, diagnostics, depth + 1)
    } else if (isPlainObject(val) || Array.isArray(val)) {
      target[key] = JSON.parse(JSON.stringify(val))
    } else if (val !== undefined) {
      target[key] = val
    }
  }
}

function cloneData(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value))
}

/** Hard red lines: independent of genre/preset/style; overrides cannot waive. */
export function auditDirectorHardRedLines(plan) {
  const violations = []
  const rc = plan?.rendererContract || {}
  if (rc.deterministic !== true) violations.push({ code: 'HARD_NONDETERMINISTIC_RENDERER' })
  const forbidden = Array.isArray(rc.forbidden) ? rc.forbidden : []
  for (const needle of ['Math.random()', 'Date.now()']) {
    if (!forbidden.includes(needle)) violations.push({ code: 'HARD_FORBIDDEN_LIST_WEAKENED', missing: needle })
  }
  if (plan?.audioPlan?.mode === 'undecided') violations.push({ code: 'HARD_AUDIO_GATE_UNDECIDED',
    remediation: 'decide audio explicitly: pass audioPlan {mode:"none"} for explicit mute, or an active mode with audioAnalysis/beats evidence, then re-plan; undecided audio never renders' })
  const shots = Array.isArray(plan?.shots) ? plan.shots : []
  if (!shots.length) violations.push({ code: 'HARD_EMPTY_SHOTS' })
  for (const shot of shots) {
    if (shot?.transition && !KNOWN_TRANSITIONS.includes(shot.transition)) {
      violations.push({ code: 'HARD_UNKNOWN_TRANSITION', shotId: shot.id || null, transition: String(shot.transition).slice(0, 80) })
    }
    if (shot?.styleOverride === true && shot?.hardRedLineWaiver === true) {
      violations.push({ code: 'HARD_STYLE_OVERRIDE_WAIVER', shotId: shot.id || null })
    }
  }
  if (plan?.styleOverride === true && plan?.hardRedLineWaiver === true) {
    violations.push({ code: 'HARD_STYLE_OVERRIDE_WAIVER', shotId: null })
  }
  return violations
}

/** Declared semantics per shot: derived from existing fields + explicit list. */
export function collectDeclaredSemantics(plan) {
  const shots = Array.isArray(plan?.shots) ? plan.shots : []
  const declared = []
  for (const shot of shots) {
    const shotId = String(shot?.id || 'unknown')
    if (shot?.transition) declared.push({ shotId, semanticId: 'shot.transition', value: shot.transition, required: true })
    if (shot?.visualGrammar?.mode) declared.push({ shotId, semanticId: 'shot.visualGrammar.mode', value: shot.visualGrammar.mode, required: true })
    const zone = shot?.infoHierarchy?.layoutZone || shot?.visualGrammar?.layoutZone
    if (zone) declared.push({ shotId, semanticId: 'shot.infoHierarchy.layoutZone', value: zone, required: true })
    if (Array.isArray(shot?.visualChangePlan) && shot.visualChangePlan.length) {
      declared.push({ shotId, semanticId: 'shot.visualChangePlan', value: shot.visualChangePlan.length, required: shot.intentionalHold !== true })
    }
    for (const extra of Array.isArray(shot?.semantics) ? shot.semantics : []) {
      if (!extra || typeof extra.id !== 'string') continue
      declared.push({ shotId, semanticId: extra.id, value: extra.value ?? null, required: extra.required !== false })
    }
    // Legacy declared-but-maybe-unconsumed fields (phase49 finding).
    const params = isPlainObject(shot?.parameters) ? shot.parameters : {}
    if (params.ease !== undefined) declared.push({ shotId, semanticId: 'beat.ease', value: params.ease, required: params.easeRequired !== false })
    if (params.morphScale !== undefined) declared.push({ shotId, semanticId: 'beat.morphScale', value: params.morphScale, required: params.morphScaleRequired !== false })
  }
  return declared
}

/** P1 degeneration audit: warnings only; intentional holds are exempt. */
export function auditShotDegeneration(plan) {
  const shots = Array.isArray(plan?.shots) ? plan.shots : []
  const warnings = []
  const runOf = (pick) => {
    let longest = 0, run = 0, prev = null
    for (const s of shots) {
      const v = pick(s)
      run = v && v === prev ? run + 1 : 1
      longest = Math.max(longest, run); prev = v
    }
    return longest
  }
  if (shots.length >= 3 && runOf(s => s?.visualGrammar?.mode) >= 3) warnings.push({ code: 'DEGEN_CONSECUTIVE_SAME_MODE' })
  if (shots.length >= 3 && runOf(s => s?.transition) >= 3) warnings.push({ code: 'DEGEN_CONSECUTIVE_SAME_TRANSITION' })
  for (const shot of shots) {
    const textHeavy = shot?.visualGrammar?.mode === 'hero-typography'
      && !(Array.isArray(shot?.visualChangePlan) && shot.visualChangePlan.length)
    if (textHeavy && shot?.intentionalHold !== true) {
      warnings.push({ code: 'DEGEN_TEXT_SLIDE_NO_INTERNAL_CHANGE', shotId: shot.id || null })
    }
  }
  return warnings
}

/**
 * Compile candidate plan + override layers (production order: genre defaults
 * already in plan, then user overrides, then director overrides) into an
 * effective plan with an executable-semantics contract.
 * rendererCapabilities: { version, semantics: [semanticId...] } — when
 * omitted, every registry semantic is assumed supported and that assumption
 * is stated in diagnostics (never silent).
 */
export function compileEffectiveDirectorPlan({ plan, overrideLayers = [], rendererCapabilities = null, requireShotTable = false } = {}) {
  const diagnostics = []
  if (!isPlainObject(plan)) {
    return { status: 'rejected', effectivePlan: null, contract: null, diagnostics: [{ code: 'MALFORMED_PLAN' }] }
  }
  const effectivePlan = cloneData(plan)
  const layers = Array.isArray(overrideLayers) ? overrideLayers : []
  layers.forEach((layer, i) => {
    if (!isPlainObject(layer)) { diagnostics.push({ code: 'INVALID_OVERRIDE_LAYER', layer: i }); return }
    mergeLayer(effectivePlan, layer, '', diagnostics)
  })
  const invalidOverride = diagnostics.some(d => d.code.startsWith('OVERRIDE_') || d.code === 'INVALID_OVERRIDE_LAYER')
  if (invalidOverride) return { status: 'rejected', effectivePlan: null, contract: null, diagnostics }

  const hard = auditDirectorHardRedLines(effectivePlan)
  if (hard.length) return { status: 'rejected', effectivePlan: null, contract: null, diagnostics: [...diagnostics, ...hard] }
  const validation = validateDirectorPlan(effectivePlan)
  if (!validation.ok) {
    return { status: 'rejected', effectivePlan: null, contract: null, diagnostics: [...diagnostics, ...validation.errors.map(e => ({ code: e.code, shotId: e.shotId || null }))] }
  }

  let supported
  let rendererVersion = 'unspecified'
  if (rendererCapabilities && Array.isArray(rendererCapabilities.semantics)) {
    supported = new Set(rendererCapabilities.semantics.map(String))
    rendererVersion = String(rendererCapabilities.version || 'unspecified')
  } else {
    supported = new Set(Object.keys(SEMANTIC_REGISTRY))
    diagnostics.push({ code: 'CAPABILITIES_ASSUMED_ALL_REGISTRY', note: 'rendererCapabilities not supplied; support assumed, realization verification still required' })
  }

  const declared = collectDeclaredSemantics(effectivePlan)
  const requiredSemantics = []
  const optionalSemantics = []
  const omittedSemantics = []
  for (const item of declared) {
    const known = Object.hasOwn(SEMANTIC_REGISTRY, item.semanticId)
    if (!known || !supported.has(item.semanticId)) {
      if (item.required) {
        diagnostics.push({ code: known ? 'REQUIRED_SEMANTIC_UNSUPPORTED' : 'REQUIRED_SEMANTIC_UNKNOWN', shotId: item.shotId, semanticId: item.semanticId })
      } else {
        omittedSemantics.push(item)
        diagnostics.push({ code: 'OPTIONAL_SEMANTIC_OMITTED', shotId: item.shotId, semanticId: item.semanticId })
      }
      continue
    }
    ;(item.required ? requiredSemantics : optionalSemantics).push(item)
  }
  if (diagnostics.some(d => d.code === 'REQUIRED_SEMANTIC_UNSUPPORTED' || d.code === 'REQUIRED_SEMANTIC_UNKNOWN')) {
    return { status: 'rejected', effectivePlan: null, contract: null, diagnostics }
  }

  // Round 103: the director plan produces its shot table by default
  // so commit precheck / thinking manifest bind the same digest the
  // renderer consumes. Underivable timing is a loud diagnostic (and
  // a rejection when requireShotTable), never a silent omission.
  const derived = shotTableFromDirectorPlan(effectivePlan)
  let shotTable = null
  if (derived.ok) {
    shotTable = { digest: derived.digest, shotCount: derived.shotCount,
      durationSec: derived.durationSec, totalFrames: derived.totalFrames,
      fps: derived.fps, rows: derived.rows }
  } else {
    diagnostics.push({ code: 'SHOT_TABLE_NOT_DERIVED', errors: derived.errors })
    if (requireShotTable) {
      return { status: 'rejected', effectivePlan: null, contract: null, diagnostics }
    }
  }
  const contract = {
    version: DIRECTOR_CONTRACT_VERSION,
    rendererVersion,
    planHash: hashDirectorArtifact(effectivePlan),
    requiredSemantics,
    optionalSemantics,
    omittedSemantics,
    shotTable,
  }
  return {
    status: 'ready',
    effectivePlan,
    contract,
    diagnostics,
    degenerationWarnings: auditShotDegeneration(effectivePlan),
  }
}

function shotSections(html) {
  const sections = new Map()
  const re = /data-shot-id=["']([^"']+)["']/g
  const marks = []
  let m
  while ((m = re.exec(html)) !== null) marks.push({ id: m[1], index: m.index })
  marks.forEach((mark, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].index : html.length
    // Include a window before the marker so attributes on the same tag count.
    const start = Math.max(0, mark.index - 400)
    if (!sections.has(mark.id)) sections.set(mark.id, html.slice(start, end))
  })
  return sections
}

function evidenceFor(item, section, samples) {
  if (!section) return { realized: false, reason: 'shot-section-missing' }
  const v = String(item.value ?? '')
  switch (item.semanticId) {
    case 'shot.transition':
      return section.includes(`data-transition="${v}"`) || section.includes(`data-transition='${v}'`)
        ? { realized: true } : { realized: false, reason: 'transition-marker-absent' }
    case 'shot.visualGrammar.mode':
      return section.includes(`data-mode="${v}"`) || section.includes(`data-visual-mode="${v}"`)
        ? { realized: true } : { realized: false, reason: 'mode-marker-absent' }
    case 'shot.infoHierarchy.layoutZone':
      return section.includes(`data-layout-zone="${v}"`)
        ? { realized: true } : { realized: false, reason: 'layout-zone-marker-absent' }
    case 'shot.visualChangePlan': {
      const animated = /@keyframes|animation\s*:|transition\s*:|requestAnimationFrame|renderAt\s*\(/.test(section)
        && /(transform|opacity|scale|translate|rotate)/.test(section)
      const shotSamples = (samples || []).filter(s => s.shotId === item.shotId)
      if (shotSamples.length >= 2) {
        const values = new Set(shotSamples.map(s => String(s.value)))
        return values.size >= 2 ? { realized: true } : { realized: false, reason: 'temporal-samples-identical' }
      }
      return animated ? { realized: true } : { realized: false, reason: 'no-animated-property' }
    }
    case 'beat.ease': {
      if (section.includes(v) && /(cubic-bezier|easing|ease)/i.test(section)) return { realized: true }
      // SMIL spline evidence: keySplines carrying the declared bezier points.
      const nums = v.match(/[\d.]+/g)
      if (nums && nums.length === 4 && section.includes(`keySplines="${nums.join(' ')}"`)) return { realized: true }
      return { realized: false, reason: 'ease-not-applied' }
    }
    case 'beat.morphScale': {
      const factor = Number(item.value)
      const scaleRe = /scale\(\s*([0-9]*\.?[0-9]+)\s*\)/g
      let sm
      while ((sm = scaleRe.exec(section)) !== null) {
        if (Math.abs(Number(sm[1]) - factor) < 0.01) return { realized: true }
      }
      // SMIL animateTransform scale evidence reaching the declared factor.
      const animRe = /animateTransform[^>]*type="scale"[^>]*values="([^"]+)"/g
      while ((sm = animRe.exec(section)) !== null) {
        const vals = sm[1].split(';').map(x => Number(x.trim()))
        if (vals.some(x => Math.abs(x - factor) < 0.01)) return { realized: true }
      }
      return { realized: false, reason: 'morph-scale-absent' }
    }
    default:
      return { realized: false, reason: 'no-evidence-rule' }
  }
}

/**
 * Verify a rendered artifact against a compiled contract. Evidence comes
 * only from the artifact itself; claimedSemantics is recorded as ignored.
 * samples: optional [{shotId, t, property, value}] temporal observations.
 */
export function verifyDirectorRealization({ contract, artifactHtml = null, samples = null, claimedSemantics = null } = {}) {
  if (!contract || !Array.isArray(contract.requiredSemantics)) {
    return { status: 'not_evaluated', reason: 'missing-contract', realizedSemantics: [], missingSemantics: [], diagnostics: [] }
  }
  const diagnostics = []
  if (claimedSemantics) diagnostics.push({ code: 'CLAIMED_SEMANTICS_IGNORED_AS_EVIDENCE' })
  if (typeof artifactHtml !== 'string' || !artifactHtml.length) {
    return {
      status: 'not_evaluated', reason: 'artifact-uninspectable',
      planHash: contract.planHash || null, artifactHash: null,
      realizedSemantics: [], missingSemantics: [...contract.requiredSemantics],
      semanticRealizationRate: null, diagnostics,
    }
  }
  const sections = shotSections(artifactHtml)
  const realizedSemantics = []
  const missingSemantics = []
  for (const item of contract.requiredSemantics) {
    const ev = evidenceFor(item, sections.get(item.shotId), samples)
    if (ev.realized) realizedSemantics.push(item)
    else missingSemantics.push({ ...item, reason: ev.reason })
  }
  const optionalRealized = (contract.optionalSemantics || []).filter(
    item => evidenceFor(item, sections.get(item.shotId), samples).realized)
  const total = contract.requiredSemantics.length
  return {
    status: missingSemantics.length ? 'realization_failed' : 'verified',
    planHash: contract.planHash || null,
    artifactHash: hashDirectorArtifact(artifactHtml),
    realizedSemantics,
    missingSemantics,
    optionalRealizedCount: optionalRealized.length,
    omittedSemantics: contract.omittedSemantics || [],
    semanticRealizationRate: total ? Number((realizedSemantics.length / total).toFixed(4)) : null,
    diagnostics,
  }
}

/** Round 103: hand the contract shot table to production-commit
 *  precheck by default. A contract without a derived table is loud,
 *  so callers cannot silently commit unbound. */
export function buildCommitPrecheckInput({ contract, deliverable = null } = {}) {
  if (!contract?.shotTable?.digest) {
    return { ok: false, code: 'contract_shot_table_missing',
      detail: 'compile the director plan first; commit precheck needs the bound shot table' }
  }
  return { ok: true, shotTable: contract.shotTable, deliverable }
}

/** A prior verification is reusable only for the exact artifact it hashed. */
export function isRealizationEvidenceCurrent(verification, artifactHtml) {
  if (!verification || verification.status !== 'verified') return false
  if (typeof artifactHtml !== 'string' || !artifactHtml.length) return false
  return verification.artifactHash === hashDirectorArtifact(artifactHtml)
}
