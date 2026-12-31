// Compact-surface meta tools (catalog/describe/invoke) with tool-access
// gate enforcement immediately before describe-registration and dispatch.
import { createToolGateway, createToolAccessGate } from './tool-taxonomy.js'
import { runWithExecutionContext, issueAuthorization, BOOT_ID, isAuthorizationRevoked, isAuthorizationCompleted, legacyAllowlistEntries } from './execution-context.js'
import { createAuthorizationStore, matchLegacyAllowlist } from './authorization-store.js'

export function createCompactMetaTools({ tool, str, obj, tools, byName, lifecycle, ctx, registerSingleTool, dynamicConfig, thinkingDir = null }) {
  const toolGate = createToolGateway(tools)
  return [
    tool('creative_catalog_search', `搜索完整创意工具目录；目录根据全部 ${tools.length} 个工具定义自动生成。`, { query: str, limit: { type: 'integer', minimum: 1, maximum: 50 } }, ['query'], async a => {
      const q = String(a?.query || '').toLowerCase()
      const matched = tools.filter(item => `${item.name} ${item.description}`.toLowerCase().includes(q))
      const items = matched.slice(0, a?.limit || 20).map(item => ({ name: item.name, description: item.description }))
      return { ok: true, query: a?.query || '', totalMatched: matched.length, count: items.length, tools: items }
    }),
    tool('creative_tool_describe', '查看某个工具的完整参数 schema，并按需将该工具注册到当前宿主工具面。', { name: str }, ['name'], async a => {
      if (lifecycle?.isDisposed?.()) return { ok: false, error: 'plugin disposed', code: 'plugin-disposed', name: a.name }
      const target = byName.get(a.name)
      if (!target) return { ok: false, error: 'tool not found', name: a.name }
      // Describe is metadata + on-demand registration: matched tools may
      // be described, unmatched are denied; dispatch (invoke) is gated.
      const record = toolGate.gate.policy.records.get(target.name)
      if (!record?.enabled) return { ok: false, error: 'denied', code: 'unmatched-denied', name: target.name }
      if (!lifecycle.hasTool(target.name)) {
        if (typeof ctx.tools?.register !== 'function') return { ok: false, error: 'host tool registration API unavailable', name: target.name, parameters: target.parameters }
        registerSingleTool(target, 'B:compact-on-demand')
      }
      return { ok: true, registered: true, name: target.name, description: target.description, parameters: target.parameters }
    }),
    tool('creative_tool_invoke', '在 Compact 模式下按工具名直接多路复用调用任意已定义的创意工具（无需等待宿主刷新会话工具列表）。', { name: str, args: obj }, ['name'], async a => {
      if (lifecycle?.isDisposed?.()) return { ok: false, error: 'plugin disposed', code: 'plugin-disposed', tool: a.name }
      if (dynamicConfig.get().masterEnabled === false) {
        return { ok: false, enabled: false, code: 'module-off', tool: a.name, message: 'dsh-creative-orchestrator 已在设置中关闭。' }
      }
      const target = byName.get(a.name)
      if (!target) return { ok: false, error: 'tool not found', code: 'tool-not-found', name: a.name }
      const projectId = a.args?.projectId || a.projectId || null
      const taskId = a.args?.taskId || a.taskId || null
      const auth = toolGate.authorize(target.name, a.activateGroup, { projectId, taskId })
      if (!auth.ok) return { ok: false, error: 'denied', code: auth.code, name: target.name, hint: 'pass activateGroup:true for lazy groups' }
      // Compact invoke calls the raw handler, so it must run the same
      // render precheck + ALS authorization as the registration wrapper.
      const renderCheck = await renderPrecheck(target.name, a.args || {}, { dir: thinkingDir, audit: toolGate.gate.audit })
      if (!renderCheck.ok) return { ok: false, error: 'render denied', code: renderCheck.code, name: target.name }
      return runWithExecutionContext(
        { projectId, taskId, toolName: target.name, authorization: renderCheck.authorization || null },
        () => target.execute(a.args || {}))
    }),
  ]
}

// Shared dispatch boundary for directly registered tools (full/guided
// surfaces): disabled/unmatched always denied; lazy tools pass under an
// audited compatibility policy until explicit activation is wired.
export function createDispatchGate(tools, { delegatedNames = [] } = {}) {
  const delegated = new Set(delegatedNames)
  const gate = createToolAccessGate(tools)
  return {
    gate,
    check(toolName) {
      const record = gate.policy.records.get(toolName)
      // R17: no blanket creative_* allowance; sibling-delegated core
      // tools pass only by exact name on the explicit delegation list.
      if (!record) return delegated.has(toolName) ? { ok: true, delegated: true } : { ok: false, code: 'unknown-tool' }
      if (!record.enabled) {
        gate.audit.push({ action: 'dispatch_denied', toolName, decision: 'deny', reasonCode: 'unmatched-denied', timestamp: Date.now() })
        return { ok: false, code: 'unmatched-denied' }
      }
      if (record.exposurePolicy === 'on_demand') {
        gate.audit.push({ action: 'legacy_lazy_dispatch', toolName, toolGroup: record.system, decision: 'allow', reasonCode: 'full-surface-compatibility', timestamp: Date.now() })
      }
      return { ok: true, record }
    },
  }
}

// Render precheck (interim central registry until executionClass metadata
// lands on every registrar): render-classified tools consult the thinking
// manifest when a projectId is supplied. Approved -> allow; stale /
// rejected / review_required -> deny; missing manifest or no projectId ->
// legacy rendering only via explicit allowlist entry (reason+owner+expiry).
import { loadThinkingManifest } from './thinking-flow.js'

export const RENDER_TOOLS = Object.freeze(new Set([
  'creative_render_execute',
  'creative_video_render_pipeline',
  'creative_video_timeline_render',
  'creative_subtitle_burnin_render',
  'creative_video_color_grade_render',
  'creative_studio_render_hub',
]))
export const RENDER_EXEMPT = Object.freeze(new Set([
  'creative_pre_render_audit', 'creative_render_plan_segments',
  'creative_render_preflight', 'creative_render_quality_evaluate',
  'creative_render_manifest_create', 'creative_render_progress',
  'creative_render_scheduler_status', 'creative_renderer_list',
]))

export async function renderPrecheck(toolName, args = {}, { dir = null, audit = null, store = null, legacyEntries = null, now = () => Date.now() } = {}) {
  if (!RENDER_TOOLS.has(toolName)) return { ok: true, policy: 'not_applicable' }
  const projectId = args?.projectId || (typeof args?.project === 'string' ? args.project : args?.project?.id) || null
  const log = (action, decision, reasonCode, extra = {}) => audit?.push({ action, toolName, projectId, decision, reasonCode, timestamp: now(), ...extra })
  const authStore = store || (dir ? createAuthorizationStore({ dir }) : null)
  if (authStore) {
    const ready = await authStore.ready()
    if (!ready.ok) { log('render_denied', 'deny', ready.code); return { ok: false, code: ready.code, policy: 'required' } }
  }
  // Legacy rendering requires an explicit allowlist entry (subject +
  // reason + owner + expiry) from the persisted store or host config.
  // No entry = loud, recoverable denial; never audit-only allow.
  const legacy = async reasonCode => {
    const entries = [...(legacyEntries || []), ...(authStore ? await authStore.legacyEntries() : []),
      ...legacyAllowlistEntries().filter(e => e.toolName || e.route)]
    const entry = matchLegacyAllowlist(entries, { toolName, projectId }, now())
    if (!entry) {
      log('render_denied', 'deny', 'legacy-not-allowlisted', { legacyReasonCode: reasonCode })
      return { ok: false, code: 'legacy-not-allowlisted', policy: 'legacy', reasonCode,
        hint: 'supply projectId with an approved thinking manifest, or a human adds a legacy allowlist entry (toolName, reason, owner, expiresAt) to authorization-state.json' }
    }
    log('legacy_allowlisted_render', 'allow', reasonCode, { legacyReason: entry.reason, legacyExpiresAt: entry.expiresAt, legacyOwner: entry.owner })
    return { ok: true, policy: 'legacy_allowlisted', authorization: issueAuthorization({
      policy: 'legacy_allowlisted', projectId, toolName, reasonCode,
      legacyEntry: entry, issuedAt: now() }) }
  }
  if (!projectId || !dir) return legacy(projectId ? 'no-manifest-dir' : 'no-project-id')
  const loaded = await loadThinkingManifest(dir, String(projectId))
  // A named project with a missing manifest is a failed normal
  // authorization; it never falls through into the legacy branch.
  if (!loaded.ok) { log('render_denied', 'deny', 'manifest-missing'); return { ok: false, code: 'manifest-missing', policy: 'required' } }
  const state = loaded.manifest.state
  if (loaded.manifest.waiver && Number(loaded.manifest.waiver.expiresAt) <= now()) {
    log('render_denied', 'deny', 'waiver-expired')
    return { ok: false, code: 'waiver-expired', policy: 'required', state }
  }
  if (state === 'approved' && args?.inputsHash && loaded.manifest.inputsHash && args.inputsHash !== loaded.manifest.inputsHash) {
    log('render_denied', 'deny', 'inputs-hash-mismatch')
    return { ok: false, code: 'inputs-hash-mismatch', policy: 'required', state }
  }
  if (state === 'approved' || state === 'rendering') {
    log('render_authorized', 'allow', `manifest-${state}`)
    const authorization = issueAuthorization({
      policy: 'required', projectId: String(projectId), toolName, state,
      inputsHash: loaded.manifest.inputsHash || null,
      expiresAt: loaded.manifest.waiver?.expiresAt || null, issuedAt: now() })
    if (authStore) await authStore.recordIssued(authorization)
    return { ok: true, policy: 'required', state, authorization }
  }
  log('render_denied', 'deny', `manifest-${state}`)
  return { ok: false, code: `manifest-${state}`, policy: 'required', state }
}

// Resume after restart: active authorizations never survive the boot
// epoch. Resume revalidates, in order: persisted revocation, persisted
// completion (no replay), manifest presence/state, waiver expiry, and
// inputsHash (authorization vs manifest vs caller). Success reissues a
// fresh authorization under the current boot epoch; the old id stays dead.
export async function resumeAuthorization(auth, { dir = null, store = null, inputsHash = null, audit = null, now = () => Date.now() } = {}) {
  const log = (decision, reasonCode) => audit?.push({ action: 'authorization_resume', toolName: auth?.toolName || null,
    projectId: auth?.projectId || null, decision, reasonCode, timestamp: now() })
  const deny = code => { log('deny', code); return { ok: false, code, policy: 'required' } }
  if (!auth || auth.policy !== 'required') return deny('authorization-not-resumable')
  const authStore = store || (dir ? createAuthorizationStore({ dir }) : null)
  if (authStore) {
    const ready = await authStore.ready()
    if (!ready.ok) return deny(ready.code)
    if (await authStore.isRevoked(auth.authorizationId)) return deny('authorization-revoked')
    if (await authStore.isCompleted(auth.authorizationId)) return deny('authorization-completed-replay')
  }
  if (isAuthorizationRevoked(auth.authorizationId)) return deny('authorization-revoked')
  if (isAuthorizationCompleted(auth.authorizationId)) return deny('authorization-completed-replay')
  if (!dir || !auth.projectId) return deny('manifest-missing')
  const loaded = await loadThinkingManifest(dir, String(auth.projectId))
  if (!loaded.ok) return deny('manifest-missing')
  const m = loaded.manifest
  if (!['approved', 'rendering'].includes(m.state)) return deny(`manifest-${m.state}`)
  if (m.waiver && Number(m.waiver.expiresAt) <= now()) return deny('waiver-expired')
  if (auth.inputsHash && m.inputsHash && auth.inputsHash !== m.inputsHash) return deny('inputs-hash-mismatch')
  if (inputsHash && m.inputsHash && inputsHash !== m.inputsHash) return deny('inputs-hash-mismatch')
  log('allow', auth.bootId === BOOT_ID ? 'resume-same-boot' : 'resume-after-restart')
  return { ok: true, policy: 'required', state: m.state, resumedFrom: auth.authorizationId, authorization: issueAuthorization({
    policy: 'required', projectId: String(auth.projectId),
    toolName: auth.toolName || null, state: m.state, inputsHash: m.inputsHash || null,
    expiresAt: m.waiver?.expiresAt || null, issuedAt: now() }) }
}
