// Executor authorization context (AsyncLocalStorage).
//
// Acceptance contract: every actual render side effect either carries a
// valid current authorization issued by renderPrecheck, or matches an
// explicit legacy allowlist entry (subject + reason + owner + expiry).
// Missing context without an allowlist match is denied, never a silent
// or audit-only allow. Stale/expired/revoked/completed authorizations
// are denied. Active authorizations carry the boot epoch and do not
// survive restart (see authorization-store.js resume path).
import { AsyncLocalStorage } from 'node:async_hooks'
import { randomBytes } from 'node:crypto'
import { BOOT_ID, matchLegacyAllowlist } from './authorization-store.js'

export { BOOT_ID }
const storage = new AsyncLocalStorage()
const revoked = new Set()
const completed = new Set()
// Bounded in-process audit ring for side effects asserted without a sink.
export const sideEffectAudit = []
const recordSideEffect = ev => { sideEffectAudit.push(ev); if (sideEffectAudit.length > 500) sideEffectAudit.splice(0, sideEffectAudit.length - 500) }
export function issueAuthorizationId() { return `auth-${BOOT_ID.slice(5)}-${randomBytes(12).toString('hex')}` }
// R14-04 opaque capability: only objects minted by issueAuthorization()
// (renderPrecheck / resume revalidation / WebUI route policy) are branded
// in this private WeakSet. A plain/spread/serialized object carrying a
// real authorizationId is a forgery and is denied at the boundary.
const brandedAuthorizations = new WeakSet()
export function issueAuthorization(fields = {}) {
  const auth = Object.freeze({ authorizationId: issueAuthorizationId(), bootId: BOOT_ID, issuedAt: Date.now(), ...fields })
  brandedAuthorizations.add(auth)
  return auth
}
export function isBrandedAuthorization(auth) {
  return Boolean(auth && typeof auth === 'object' && brandedAuthorizations.has(auth))
}
export function revokeAuthorization(authorizationId) {
  if (authorizationId) revoked.add(String(authorizationId))
  return { ok: true, revoked: revoked.size }
}
export function isAuthorizationRevoked(authorizationId) {
  return Boolean(authorizationId && revoked.has(String(authorizationId)))
}
export function completeAuthorization(authorizationId) {
  if (authorizationId) completed.add(String(authorizationId))
  return { ok: true, completed: completed.size }
}
export function isAuthorizationCompleted(authorizationId) {
  return Boolean(authorizationId && completed.has(String(authorizationId)))
}

// Built-in migration allowlist: internal side-effect boundaries reached
// by non-project-scoped pipelines (audio mastering, finalizer, probes
// that shell to ffmpeg). Each entry expires; after expiry the boundary
// denies until the pipeline carries project authorization or a human
// renews the entry with a fresh reason. Tool-level legacy rendering
// (renderPrecheck) has NO built-in entries: it needs a dataRoot entry.
export const BUILTIN_LEGACY_ALLOWLIST = Object.freeze([
  { boundary: 'render-executor', reason: 'internal render executor reached by pipelines not yet project-scoped', owner: 'dsh-maintainers', expiresAt: Date.parse('2027-03-31T00:00:00Z') },
  { boundary: 'process:*', reason: 'render-capable subprocess from internal pipelines not yet project-scoped', owner: 'dsh-maintainers', expiresAt: Date.parse('2027-03-31T00:00:00Z') },
])
let configuredLegacyEntries = []
export function configureLegacyAllowlist(entries = []) {
  configuredLegacyEntries = Array.isArray(entries) ? [...entries] : []
  return { ok: true, count: configuredLegacyEntries.length }
}
export function legacyAllowlistEntries() {
  return [...BUILTIN_LEGACY_ALLOWLIST, ...configuredLegacyEntries]
}

export function runWithExecutionContext(context, fn) {
  return storage.run(Object.freeze({ ...context }), fn)
}

export function getExecutionContext() {
  return storage.getStore() || null
}

// Called at the side-effect boundary (render executor run, subprocess
// spawn wrappers). Returns { ok, policy, explicit, context }.
export function assertRenderSideEffect(toolName, { audit = null, now = Date.now } = {}) {
  const ctx = getExecutionContext()
  const auth = ctx?.authorization || null
  const log = (action, decision, reasonCode, extra = {}) => { const ev = {
    action, toolName, projectId: ctx?.projectId || auth?.projectId || null,
    taskId: ctx?.taskId || null, decision, reasonCode, timestamp: now(), ...extra,
  }; recordSideEffect(ev); audit?.push(ev) }
  if (!auth) {
    const entry = matchLegacyAllowlist(legacyAllowlistEntries(),
      { boundary: toolName, toolName, projectId: ctx?.projectId || null }, now())
    if (entry) {
      log('legacy_allowlisted_render', 'allow', ctx ? 'no-authorization-in-context' : 'no-execution-context',
        { legacyReason: entry.reason, legacyExpiresAt: entry.expiresAt, legacyOwner: entry.owner })
      return { ok: true, policy: 'legacy_allowlisted', explicit: true, context: ctx, legacyEntry: entry }
    }
    log('render_denied', 'deny', 'legacy-not-allowlisted')
    return { ok: false, code: 'legacy-not-allowlisted', policy: 'legacy', context: ctx }
  }
  if (!isBrandedAuthorization(auth)) {
    log('render_denied', 'deny', 'authorization-unbranded')
    return { ok: false, code: 'authorization-unbranded', policy: auth.policy || null, context: ctx }
  }
  // R14-05 ALS binding: context dimensions must match the authorization.
  // R15-05: a bound dimension must be present AND equal; omitting it
  // in the consuming context is substitution, not a match.
  if (auth.taskId && String(ctx?.taskId ?? '') !== String(auth.taskId)) {
    log('render_denied', 'deny', 'authorization-task-mismatch')
    return { ok: false, code: 'authorization-task-mismatch', policy: auth.policy, context: ctx }
  }
  if (auth.purpose && String(ctx?.purpose ?? '') !== String(auth.purpose)) {
    log('render_denied', 'deny', 'authorization-purpose-mismatch')
    return { ok: false, code: 'authorization-purpose-mismatch', policy: auth.policy, context: ctx }
  }
  if (auth.policy === 'legacy_unplanned' || auth.policy === 'legacy_allowlisted') {
    // Legacy authorization is only valid if it was issued against a
    // matching, unexpired allowlist entry.
    const entry = matchLegacyAllowlist(legacyAllowlistEntries(),
      { toolName: auth.toolName || toolName, boundary: toolName, route: auth.route || null, projectId: auth.projectId || ctx?.projectId || null }, now())
    if (!entry && !auth.legacyEntry) {
      log('render_denied', 'deny', 'legacy-not-allowlisted')
      return { ok: false, code: 'legacy-not-allowlisted', policy: auth.policy, context: ctx }
    }
    const e = entry || auth.legacyEntry
    if (Number(e.expiresAt) <= now()) {
      log('render_denied', 'deny', 'legacy-entry-expired')
      return { ok: false, code: 'legacy-entry-expired', policy: auth.policy, context: ctx }
    }
    log('legacy_allowlisted_render', 'allow', auth.reasonCode || 'legacy-allowlisted',
      { legacyReason: e.reason, legacyExpiresAt: e.expiresAt, legacyOwner: e.owner })
    return { ok: true, policy: 'legacy_allowlisted', explicit: true, context: ctx, legacyEntry: e }
  }
  if (isAuthorizationRevoked(auth.authorizationId)) {
    log('render_denied', 'deny', 'authorization-revoked')
    return { ok: false, code: 'authorization-revoked', policy: auth.policy, context: ctx }
  }
  if (isAuthorizationCompleted(auth.authorizationId)) {
    log('render_denied', 'deny', 'authorization-completed-replay')
    return { ok: false, code: 'authorization-completed-replay', policy: auth.policy, context: ctx }
  }
  if (auth.policy === 'required') {
    if (auth.bootId && auth.bootId !== BOOT_ID) {
      log('render_denied', 'deny', 'authorization-boot-mismatch')
      return { ok: false, code: 'authorization-boot-mismatch', policy: 'required', context: ctx }
    }
    if (auth.expiresAt && Number(auth.expiresAt) <= now()) {
      log('render_denied', 'deny', 'authorization-expired')
      return { ok: false, code: 'authorization-expired', policy: 'required', context: ctx }
    }
    if (!['approved', 'rendering'].includes(auth.state)) { // completed = replay, denied
      log('render_denied', 'deny', `authorization-state-${auth.state || 'unknown'}`)
      return { ok: false, code: `authorization-state-${auth.state || 'unknown'}`, policy: 'required', context: ctx }
    }
    if (auth.projectId && String(ctx?.projectId ?? '') !== String(auth.projectId)) {
      log('render_denied', 'deny', 'authorization-project-mismatch')
      return { ok: false, code: 'authorization-project-mismatch', policy: 'required', context: ctx }
    }
    log('render_side_effect_authorized', 'allow', `manifest-${auth.state}`)
    return { ok: true, policy: 'required', explicit: true, context: ctx }
  }
  log('render_denied', 'deny', 'authorization-unknown-policy')
  return { ok: false, code: 'authorization-unknown-policy', policy: auth.policy || null, context: ctx }
}
