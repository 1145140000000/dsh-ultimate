import { createHash } from 'node:crypto'

export const EXECUTION_MODES = Object.freeze(['manual', 'copilot', 'autopilot'])
export const SIDE_EFFECTS = Object.freeze(['none', 'filesystem', 'network', 'external'])
export const RISK_LEVELS = Object.freeze(['low', 'medium', 'high', 'critical'])
export const APPROVAL_POLICIES = Object.freeze(['on-risk', 'always', 'never'])

const rank = new Map(RISK_LEVELS.map((value, index) => [value, index]))
const safeCapability = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,95}$/.test(value)

export function stepPolicyFingerprint(step = {}) {
  const scope = {
    action: String(step.action || ''),
    sideEffect: step.sideEffect === undefined ? 'none' : step.sideEffect,
    riskLevel: step.riskLevel === undefined ? 'low' : step.riskLevel,
    approvalPolicy: step.approvalPolicy === undefined ? 'on-risk' : step.approvalPolicy,
    requiredCapabilities: step.requiredCapabilities === undefined ? [] : step.requiredCapabilities,
  }
  return createHash('sha256').update(JSON.stringify(scope)).digest('hex')
}

/** Pure policy decision; it never performs an action or infers a grant. */
export function evaluateStepExecution(step = {}, execution = {}) {
  const mode = EXECUTION_MODES.includes(execution.mode) ? execution.mode : 'copilot'
  if (mode === 'manual') return { allowed: false, mode, reason: 'manual-mode', requiresApproval: false }

  const sideEffect = step.sideEffect === undefined ? 'none' : step.sideEffect
  const riskLevel = step.riskLevel === undefined ? 'low' : step.riskLevel
  const approvalPolicy = step.approvalPolicy === undefined ? 'on-risk' : step.approvalPolicy
  const rawCapabilities = step.requiredCapabilities === undefined ? [] : step.requiredCapabilities
  const fingerprint = stepPolicyFingerprint(step)
  if (!SIDE_EFFECTS.includes(sideEffect) || !RISK_LEVELS.includes(riskLevel) || !APPROVAL_POLICIES.includes(approvalPolicy) || !Array.isArray(rawCapabilities) || rawCapabilities.some(value => !safeCapability(value))) {
    return { allowed: false, mode, reason: 'invalid-step-execution-policy', requiresApproval: false, fingerprint }
  }
  const requiredCapabilities = [...new Set(rawCapabilities)]
  const approval = step.approval || {}
  const approved = approval.status === 'approved' && approval.scopeHash === fingerprint
  if (approved) return { allowed: true, mode, reason: 'explicit-step-approval', requiresApproval: false, fingerprint }

  if (approvalPolicy === 'always') return { allowed: false, mode, reason: 'step-requires-explicit-approval', requiresApproval: true, fingerprint }

  if (mode === 'copilot') {
    const risky = sideEffect !== 'none' || rank.get(riskLevel) >= rank.get('medium') || requiredCapabilities.length > 0
    if (risky) return { allowed: false, mode, reason: 'copilot-risk-gate', requiresApproval: true, fingerprint }
    return { allowed: true, mode, reason: 'copilot-low-risk', requiresApproval: false, fingerprint }
  }

  const grant = execution.autopilot && typeof execution.autopilot === 'object' ? execution.autopilot : {}
  if (grant.enabled !== true) return { allowed: false, mode, reason: 'autopilot-not-authorized', requiresApproval: true, fingerprint }
  const allowedSideEffects = Array.isArray(grant.allowedSideEffects) ? grant.allowedSideEffects : ['none']
  if (!allowedSideEffects.includes(sideEffect)) return { allowed: false, mode, reason: 'side-effect-not-authorized', requiresApproval: true, fingerprint }
  const maxRisk = RISK_LEVELS.includes(grant.maxRiskLevel) ? grant.maxRiskLevel : 'low'
  if (rank.get(riskLevel) > rank.get(maxRisk)) return { allowed: false, mode, reason: 'risk-exceeds-autopilot-grant', requiresApproval: true, fingerprint }
  const allowedCapabilities = new Set(Array.isArray(grant.allowedCapabilities) ? grant.allowedCapabilities.filter(safeCapability) : [])
  const missing = requiredCapabilities.filter(capability => !allowedCapabilities.has(capability))
  if (missing.length) return { allowed: false, mode, reason: 'capability-not-authorized', requiresApproval: true, missingCapabilities: missing, fingerprint }
  return { allowed: true, mode, reason: 'autopilot-authorized', requiresApproval: false, fingerprint }
}
