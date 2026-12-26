import { evaluateStepExecution, EXECUTION_MODES } from './execution-policy.js'

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

export function nextIdleDelay(currentMs, baseMs = 1000, maxMs = 5000) {
  const base = Math.max(100, Number.isFinite(Number(baseMs)) ? Number(baseMs) : 1000)
  const max = Math.max(base, Number.isFinite(Number(maxMs)) ? Number(maxMs) : 5000)
  const current = Math.max(base, Number.isFinite(Number(currentMs)) ? Number(currentMs) : base)
  return Math.min(max, Math.ceil(current * 1.5))
}

/**
 * Opt-in worker. Every step passes through the persisted execution policy;
 * the plugin never guesses an executor and never starts a worker by itself.
 */
export function createWorker({
  store,
  workerId,
  executeStep,
  resumeStep,
  pollIntervalMs,
  maxPollIntervalMs,
  leaseMs,
  retryFailed = false,
  capabilities,
  onError = () => {},
  onEvent = () => {},
} = {}) {
  if (!store || typeof store.claimNextTask !== 'function') throw new Error('worker requires a compatible task store')
  if (typeof workerId !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(workerId)) throw new Error('invalid worker id')
  if (typeof executeStep !== 'function') throw new Error('worker requires an explicit executeStep adapter')
  if (capabilities !== undefined && (!Array.isArray(capabilities) || capabilities.length > 256 || capabilities.some(value => typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,95}$/.test(value)))) throw new TypeError('worker capabilities must be an array of safe capability names')
  const workerCapabilities = capabilities === undefined ? undefined : [...new Set(capabilities)]

  let effectiveLeaseMs = Math.max(5000, Math.min(300000, Number.isFinite(Number(leaseMs)) ? Number(leaseMs) : 30000))
  let stopping = false
  let loopPromise = null
  let current = null
  let runOncePromise = null
  let basePollMs = Math.max(100, Number.isFinite(Number(pollIntervalMs)) ? Number(pollIntervalMs) : 1000)
  let idlePollMs = basePollMs
  let maxIdlePollMs = Math.max(basePollMs, Number.isFinite(Number(maxPollIntervalMs)) ? Number(maxPollIntervalMs) : 5000)
  const metrics = { claimed: 0, completed: 0, failed: 0, approvals: 0, stepsCompleted: 0, lastRunAt: null, lastEventAt: null }
  const emit = (type, detail = {}) => { const event = { type, workerId, at: new Date().toISOString(), ...detail }; metrics.lastEventAt = event.at; try { onEvent(event) } catch (error) { try { onError(error, { phase: 'event-observer', eventType: type }) } catch {} } }
  let executionSettings = { mode: 'copilot', autopilot: { enabled: false, allowedSideEffects: ['none'], maxRiskLevel: 'low', allowedCapabilities: [] } }

  const refreshSettings = async () => {
    if (typeof store.readSettings !== 'function') return executionSettings
    const saved = await store.readSettings()
    const execution = saved?.execution || {}
    executionSettings = {
      ...executionSettings,
      ...execution,
      mode: EXECUTION_MODES.includes(execution.mode) ? execution.mode : 'copilot',
      autopilot: { enabled: execution.autopilot?.enabled === true, allowedSideEffects: Array.isArray(execution.autopilot?.allowedSideEffects) ? [...execution.autopilot.allowedSideEffects] : ['none'], maxRiskLevel: execution.autopilot?.maxRiskLevel || 'low', allowedCapabilities: Array.isArray(execution.autopilot?.allowedCapabilities) ? [...execution.autopilot.allowedCapabilities] : [] },
    }
    if (pollIntervalMs === undefined && Number.isFinite(Number(execution.pollIntervalMs))) basePollMs = Math.max(100, Number(execution.pollIntervalMs))
    if (leaseMs === undefined && Number.isFinite(Number(execution.leaseMs))) effectiveLeaseMs = Math.max(5000, Math.min(300000, Number(execution.leaseMs)))
    if (maxPollIntervalMs === undefined) maxIdlePollMs = Math.max(basePollMs, Math.min(30000, basePollMs * 5))
    idlePollMs = Math.max(basePollMs, idlePollMs)
    return executionSettings
  }
  const settingsReady = refreshSettings()

  const runOnceInternal = async () => {
    await settingsReady
    await refreshSettings()
    if (stopping) return { status: 'stopped' }
    if (executionSettings.mode === 'manual') return { status: 'manual-mode', mode: 'manual' }

    const task = await store.claimNextTask(workerId, effectiveLeaseMs, workerCapabilities === undefined ? undefined : { capabilities: workerCapabilities })
    if (!task) return { status: 'idle' }

    const controller = new AbortController()
    const leaseState = { lost: false }
    current = { taskId: task.id, controller, leaseState }
    metrics.claimed++; metrics.lastRunAt = new Date().toISOString(); emit('task-claimed', { taskId: task.id, stepCount: task.steps.length })
    const heartbeat = setInterval(async () => {
      try { await store.heartbeatTask(task.id, workerId, effectiveLeaseMs) }
      catch (error) { leaseState.lost = true; controller.abort(error) }
    }, Math.max(1000, Math.floor(effectiveLeaseMs / 3)))
    heartbeat.unref?.()

    const checkpoint = async (stepId, data) => {
      if (leaseState.lost) throw new Error('worker lease lost')
      const saved = await store.checkpoint(task.id, stepId, data, workerId); emit('step-checkpointed', { taskId: task.id, stepId }); return saved
    }

    try {
      for (const originalStep of task.steps) {
        if (controller.signal.aborted) throw controller.signal.reason || new Error('worker aborted')
        if (['completed', 'skipped'].includes(originalStep.status)) continue

        const dependencies = Array.isArray(originalStep.dependsOn) ? originalStep.dependsOn : []
        const unresolved = dependencies.filter(id => !task.steps.some(candidate => candidate.id === id && ['completed', 'skipped'].includes(candidate.status)))
        if (unresolved.length) { await store.releaseTask(task.id, workerId, `step ${originalStep.id} is waiting for dependencies: ${unresolved.join(', ')}`); emit('task-blocked-dependency', { taskId: task.id, stepId: originalStep.id, unresolved }); return { status: 'blocked-dependency', taskId: task.id, stepId: originalStep.id, unresolved } }
        // Re-read grants at every step boundary so revoked permissions affect long tasks.
        await refreshSettings()
        const decision = evaluateStepExecution(originalStep, executionSettings)
        let requiresHumanGate = false
        try { const action = typeof originalStep.action === 'string' ? JSON.parse(originalStep.action) : originalStep.action; requiresHumanGate = action?.manual === true } catch {}
        if (requiresHumanGate && originalStep.approval?.status !== 'approved') {
          if (typeof store.requestStepApproval === 'function') await store.requestStepApproval(task.id, originalStep.id, { reason: 'manual workflow gate requires explicit human approval' }, workerId)
          metrics.approvals++; emit('approval-required', { taskId: task.id, stepId: originalStep.id, reason: 'manual-gate-requires-approval' }); return { status: 'awaiting-approval', taskId: task.id, stepId: originalStep.id, mode: decision.mode, reason: 'manual-gate-requires-approval', missingCapabilities: [] }
        }
        if (!decision.allowed) {
          if (decision.requiresApproval && typeof store.requestStepApproval === 'function') {
            await store.requestStepApproval(task.id, originalStep.id, { reason: decision.reason }, workerId)
            metrics.approvals++; emit('approval-required', { taskId: task.id, stepId: originalStep.id, reason: decision.reason })
            return { status: 'awaiting-approval', taskId: task.id, stepId: originalStep.id, mode: decision.mode, reason: decision.reason, missingCapabilities: decision.missingCapabilities || [] }
          }
          await store.releaseTask(task.id, workerId, `execution blocked by policy: ${decision.reason}`)
          return { status: 'blocked-by-policy', taskId: task.id, stepId: originalStep.id, mode: decision.mode, reason: decision.reason }
        }

        let resume = false
        if (originalStep.status === 'checkpointed') {
          if (typeof resumeStep !== 'function') {
            await store.releaseTask(task.id, workerId, `step ${originalStep.id} has checkpoint but no resume adapter`)
            return { status: 'paused-needs-resume-adapter', taskId: task.id, stepId: originalStep.id }
          }
          resume = true
        } else if (originalStep.status === 'failed' && !retryFailed) {
          await store.releaseTask(task.id, workerId, `step ${originalStep.id} failed; explicit retry policy required`)
          return { status: 'paused-needs-retry-approval', taskId: task.id, stepId: originalStep.id }
        }

        await store.updateStep(task.id, originalStep.id, 'running', {}, workerId)
        emit('step-started', { taskId: task.id, stepId: originalStep.id, attempt: (originalStep.attempts || 0) + 1, resume })
        const context = {
          task,
          workerId,
          signal: controller.signal,
          idempotencyKey: originalStep.idempotencyKey,
          checkpoint,
          resumeData: resume ? originalStep.checkpoint?.data : undefined,
          executionMode: decision.mode,
          executionAuthorization: decision.reason,
        }
        let manualGate = false
        try {
          const action = typeof originalStep.action === 'string' ? JSON.parse(originalStep.action) : originalStep.action
          manualGate = action?.manual === true
        } catch {}
        if (manualGate) {
          const output = { manualApproval: true, reviewer: originalStep.approval?.reviewer || 'operator', note: originalStep.approval?.note || '', completedBy: 'human-gate' }
          await store.updateStep(task.id, originalStep.id, 'completed', { output }, workerId)
          originalStep.status = 'completed'; originalStep.output = output
          continue
        }
        const output = resume
          ? await resumeStep(originalStep, context)
          : await executeStep(originalStep, context)
        if (controller.signal.aborted) throw controller.signal.reason || new Error('worker aborted')
        const persistedOutput = output === undefined ? null : output
        await store.updateStep(task.id, originalStep.id, 'completed', { output: persistedOutput }, workerId)
        originalStep.status = 'completed'; originalStep.output = persistedOutput; metrics.stepsCompleted++; emit('step-completed', { taskId: task.id, stepId: originalStep.id })
      }

      if (leaseState.lost) throw new Error('worker lease lost')
      await store.transition(task.id, 'completed', 'all steps completed', workerId)
      metrics.completed++; emit('task-completed', { taskId: task.id })
      return { status: 'completed', taskId: task.id }
    } catch (error) {
      if (stopping && !leaseState.lost) {
        try { await store.releaseTask(task.id, workerId, 'worker stopping') } catch {}
        return { status: 'paused', taskId: task.id }
      }
      if (!leaseState.lost) {
        try {
          const fresh = await store.getTask(task.id)
          const active = fresh?.steps?.find(step => step.status === 'running')
          if (active) await store.updateStep(task.id, active.id, 'failed', { error: error?.message || String(error) }, workerId)
          await store.transition(task.id, 'failed', error?.message || String(error), workerId)
        } catch (persistError) { onError(persistError, { phase: 'persist-failure', taskId: task.id }) }
      }
      metrics.failed++; emit('task-failed', { taskId: task.id, error: error?.message || String(error) }); onError(error, { phase: 'execute', taskId: task.id })
      return { status: leaseState.lost ? 'lease-lost' : 'failed', taskId: task.id, error: error?.message || String(error) }
    } finally {
      clearInterval(heartbeat)
      current = null
    }
  }

  const runOnce = async () => {
    if (runOncePromise) return { status: 'busy', taskId: current?.taskId || null }
    runOncePromise = runOnceInternal()
    try { return await runOncePromise } finally { runOncePromise = null }
  }

  const start = () => {
    if (loopPromise) return loopPromise
    stopping = false
    loopPromise = (async () => {
      await settingsReady
      while (!stopping) {
        try {
          const result = await runOnce()
          if (result.status === 'idle' || result.status === 'manual-mode') {
            await sleep(idlePollMs)
            idlePollMs = nextIdleDelay(idlePollMs, basePollMs, maxIdlePollMs)
          } else idlePollMs = basePollMs
        } catch (error) {
          onError(error, { phase: 'poll' })
          await sleep(idlePollMs)
          idlePollMs = nextIdleDelay(idlePollMs, basePollMs, maxIdlePollMs)
        }
      }
    })().finally(() => { loopPromise = null })
    return loopPromise
  }

  const stop = async () => {
    stopping = true
    current?.controller.abort(new Error('worker stopping'))
    if (loopPromise) await loopPromise
  }

  return {
    runOnce, start, stop,
    get settings() { return { pollIntervalMs: basePollMs, maxPollIntervalMs: maxIdlePollMs, leaseMs: effectiveLeaseMs, mode: executionSettings.mode, autopilot: { ...executionSettings.autopilot } } },
    get running() { return Boolean(loopPromise) },
    get currentTaskId() { return current?.taskId || null },
    get metrics() { return { ...metrics } },
    get status() { return { workerId, running: Boolean(loopPromise), stopping, currentTaskId: current?.taskId || null, capabilities: workerCapabilities ? [...workerCapabilities] : null, settings: { mode: executionSettings.mode, leaseMs: effectiveLeaseMs, pollIntervalMs: basePollMs, maxPollIntervalMs: maxIdlePollMs }, metrics: { ...metrics } } },
  }
}
