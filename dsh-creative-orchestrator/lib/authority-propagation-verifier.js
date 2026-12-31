// Round 41 independent propagation verifier (GPT RB-41-10).
// Deliberately does NOT import authority-propagation.js or call
// producer validation: own canonicalization, digest, and chain
// derivation from exported records. It validates exported claims
// against the protocol; it cannot establish that a malicious host
// actually enforced isolation, and says so in every report.
import { createHash } from 'node:crypto'

function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) {
    return '[' + v.map(canon).join(',') + ']'
  }
  const keys = Object.keys(v).sort()
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canon(v[k]))
    .join(',') + '}'
}
function digestState(s) {
  const copy = { ...s }
  delete copy.authorityDigest
  return createHash('sha256')
    .update('dsh.authority-state/1\0' + canon(copy)).digest('hex')
}
const sub = (a, b) => Array.isArray(a) && Array.isArray(b) &&
  a.every((x) => b.includes(x))

export function verifyPropagationChainIndependently(input = {}) {
  const states = Array.isArray(input.states) ? input.states : null
  if (!states || !states.length) {
    return { ok: false, code: 'propagation_verify_input_invalid' }
  }
  const findings = []
  const byDigest = new Map()
  for (const s of states) {
    if (!s || typeof s !== 'object' ||
        typeof s.authorityDigest !== 'string') {
      findings.push({ code: 'malformed_state' }); continue
    }
    if (digestState(s) !== s.authorityDigest) {
      findings.push({ code: 'digest_mismatch', operationId: s.operationId })
    }
    if (byDigest.has(s.authorityDigest)) {
      findings.push({ code: 'duplicate_state', operationId: s.operationId })
    }
    byDigest.set(s.authorityDigest, s)
    if (s.authorizes === true || s.hostAttested === true) {
      findings.push({ code: 'authority_claim_in_record',
        operationId: s.operationId })
    }
  }
  const roots = states.filter((s) => s && s.parentDigest === null)
  if (roots.length !== 1) {
    findings.push({ code: 'root_count_not_one', roots: roots.length })
  }
  const origin = roots.length ? roots[0].originOperationId : null
  // Budget accounting per parent (diamond double-spend check).
  const childBudget = new Map()
  for (const s of states) {
    if (!s || typeof s !== 'object') continue
    if (origin !== null && s.originOperationId !== origin) {
      findings.push({ code: 'origin_changed', operationId: s.operationId })
    }
    if (s.parentDigest === null) {
      if (!Array.isArray(s.lineage) || s.lineage.length !== 0) {
        findings.push({ code: 'root_lineage_nonempty',
          operationId: s.operationId })
      }
      continue
    }
    const p = byDigest.get(s.parentDigest)
    if (!p) {
      findings.push({ code: 'parent_missing', operationId: s.operationId })
      continue
    }
    if (!sub(s.scope, p.scope)) {
      findings.push({ code: 'scope_amplified', operationId: s.operationId })
    }
    if (!sub(s.effects, p.effects)) {
      findings.push({ code: 'effects_amplified', operationId: s.operationId })
    }
    if (!(s.expiresAt <= p.expiresAt)) {
      findings.push({ code: 'expiry_extended', operationId: s.operationId })
    }
    if (!(s.budget <= p.budget)) {
      findings.push({ code: 'budget_increased', operationId: s.operationId })
    }
    if (s.consumptionSemantics !== p.consumptionSemantics) {
      findings.push({ code: 'consumption_semantics_changed',
        operationId: s.operationId })
    }
    const expected = [...(p.lineage || []), p.authorityDigest]
    if (canon(s.lineage) !== canon(expected)) {
      findings.push({ code: 'lineage_mismatch', operationId: s.operationId })
    }
    if (s.depth !== p.depth + 1) {
      findings.push({ code: 'depth_mismatch', operationId: s.operationId })
    }
    childBudget.set(p.authorityDigest,
      (childBudget.get(p.authorityDigest) || 0) + s.budget)
  }
  for (const [pd, total] of childBudget) {
    const p = byDigest.get(pd)
    if (p && total > p.budget) {
      findings.push({ code: 'child_budget_exceeds_parent',
        operationId: p.operationId, total, parentBudget: p.budget })
    }
  }
  const report = {
    ok: findings.length === 0,
    stateCount: states.length, findings,
    authorizes: false, hostAttested: false,
    isolationEnforcementProven: false,
    note: 'records verified against protocol; host enforcement of isolation is not established by records alone',
  }
  report.reportDigest = createHash('sha256')
    .update('dsh.propagation-verify/1\0' + canon(
      { ...report, reportDigest: undefined })).digest('hex')
  return report
}
