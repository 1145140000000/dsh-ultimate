import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateStepExecution, stepPolicyFingerprint } from '../lib/execution-policy.js'

const safe = { sideEffect: 'none', riskLevel: 'low', approvalPolicy: 'on-risk', requiredCapabilities: [] }

test('manual mode never grants worker execution', () => {
  const result = evaluateStepExecution(safe, { mode: 'manual' })
  assert.equal(result.allowed, false)
  assert.equal(result.reason, 'manual-mode')
})

test('copilot allows low-risk local steps but gates risky or side-effecting steps', () => {
  assert.equal(evaluateStepExecution(safe, { mode: 'copilot' }).allowed, true)
  const risky = evaluateStepExecution({ ...safe, riskLevel: 'medium' }, { mode: 'copilot' })
  assert.equal(risky.requiresApproval, true)
  const external = evaluateStepExecution({ ...safe, sideEffect: 'external' }, { mode: 'copilot' })
  assert.equal(external.reason, 'copilot-risk-gate')
  const capability = evaluateStepExecution({ ...safe, requiredCapabilities: ['render.write'] }, { mode: 'copilot' })
  assert.equal(capability.requiresApproval, true)
})

test('autopilot is deny-by-default and constrained by side effect, risk and capabilities', () => {
  const step = { ...safe, sideEffect: 'filesystem', riskLevel: 'medium', requiredCapabilities: ['media.write'] }
  assert.equal(evaluateStepExecution(step, { mode: 'autopilot' }).reason, 'autopilot-not-authorized')
  const denied = evaluateStepExecution(step, { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['none'], maxRiskLevel: 'low', allowedCapabilities: [] } })
  assert.equal(denied.reason, 'side-effect-not-authorized')
  const missing = evaluateStepExecution(step, { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['filesystem'], maxRiskLevel: 'medium', allowedCapabilities: [] } })
  assert.equal(missing.reason, 'capability-not-authorized')
  const allowed = evaluateStepExecution(step, { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['filesystem'], maxRiskLevel: 'medium', allowedCapabilities: ['media.write'] } })
  assert.equal(allowed.allowed, true)
})

test('explicit approval is bound to the step policy fingerprint', () => {
  const step = { ...safe, sideEffect: 'network' }
  const fingerprint = stepPolicyFingerprint(step)
  assert.equal(evaluateStepExecution({ ...step, approval: { status: 'approved', scopeHash: fingerprint } }, { mode: 'copilot' }).allowed, true)
  assert.equal(evaluateStepExecution({ ...step, action: 'changed', approval: { status: 'approved', scopeHash: fingerprint } }, { mode: 'copilot' }).allowed, false)
})

test('corrupt or unknown step policy fails closed rather than falling back to low risk', () => {
  assert.equal(evaluateStepExecution({ ...safe, sideEffect: 'shell' }, { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['none', 'shell'], maxRiskLevel: 'critical' } }).reason, 'invalid-step-execution-policy')
  assert.equal(evaluateStepExecution({ ...safe, requiredCapabilities: ['../escape'] }, { mode: 'copilot' }).allowed, false)
})
