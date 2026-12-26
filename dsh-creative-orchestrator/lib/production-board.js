const clone = value => JSON.parse(JSON.stringify(value))

function stepPhase(step = {}) {
  const action = typeof step.action === 'string' ? (() => { try { return JSON.parse(step.action) } catch { return {} } })() : (step.action || {})
  const key = `${step.id || ''} ${step.title || ''} ${action.tool || ''} ${action.skill || ''} ${action.prompt || ''}`.toLowerCase()
  if (/research|reference|observe|brief|script|concept|director/.test(key)) return 'preproduction'
  if (/storyboard|canvas|diagram|shotcraft|styleframe|character|asset|material/.test(key)) return 'development'
  if (/pilot|prototype|preview|approval/.test(key)) return 'prototype'
  if (/render|production|motion|compose|edit|timeline|audio|mix/.test(key)) return 'production'
  if (/qa|quality|review|inspect|accept|gate|release|delivery|export/.test(key)) return 'postproduction'
  return 'workflow'
}

export function summarizeProductionTask(task = {}) {
  const steps = Array.isArray(task.steps) ? task.steps : []
  const completed = steps.filter(step => ['completed', 'skipped'].includes(step.status)).length
  const active = steps.find(step => step.status === 'running' || step.status === 'checkpointed') || null
  const pendingApproval = steps.filter(step => step.approval?.status === 'pending').map(step => ({ stepId: step.id, title: step.title, reason: step.approval.reason || null }))
  const failed = steps.filter(step => step.status === 'failed').map(step => ({ stepId: step.id, title: step.title, error: step.error || null }))
  const phases = {}
  for (const step of steps) {
    const phase = stepPhase(step)
    phases[phase] ||= { total: 0, completed: 0, failed: 0, pending: 0, running: 0 }
    phases[phase].total++
    if (['completed', 'skipped'].includes(step.status)) phases[phase].completed++
    else if (step.status === 'failed') phases[phase].failed++
    else if (step.status === 'running' || step.status === 'checkpointed') phases[phase].running++
    else phases[phase].pending++
  }
  return {
    id: task.id,
    title: task.title,
    goal: task.goal,
    status: task.status,
    revision: task.revision,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    progress: { completed, total: steps.length, percent: steps.length ? Math.round(completed / steps.length * 100) : 0 },
    activeStep: active ? { id: active.id, title: active.title, status: active.status, phase: stepPhase(active), attempts: active.attempts || 0 } : null,
    blockers: { approvals: pendingApproval, failures: failed, leaseOwner: task.lease?.workerId || null, leaseExpiresAt: task.lease?.expiresAt || null },
    phases,
    recentEvents: (Array.isArray(task.events) ? task.events : []).slice(-8).map(event => clone(event)),
  }
}

export function summarizeProductionBoard(tasks = []) {
  const items = tasks.map(summarizeProductionTask)
  const counts = { total: items.length, queued: 0, running: 0, paused: 0, failed: 0, completed: 0, cancelled: 0, awaitingApproval: 0 }
  const phaseTotals = {}
  for (const item of items) {
    if (Object.hasOwn(counts, item.status)) counts[item.status]++
    if (item.blockers.approvals.length) counts.awaitingApproval++
    for (const [phase, value] of Object.entries(item.phases)) {
      phaseTotals[phase] ||= { total: 0, completed: 0, failed: 0, pending: 0, running: 0 }
      for (const key of ['total', 'completed', 'failed', 'pending', 'running']) phaseTotals[phase][key] += value[key]
    }
  }
  return { generatedAt: new Date().toISOString(), counts, phases: phaseTotals, tasks: items }
}
