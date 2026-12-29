import test from 'node:test'
import assert from 'node:assert/strict'
import { assessSearchEvidence, assessMemorySync } from '../lib/evidence-gates.js'

const good = {
  provider: 'doubao', sourceUrl: 'https://example.com/a', retrievedAt: 1,
  contentHash: 'h1', verificationStatus: 'verified', usagePermission: 'cleared',
}
test('v390 search evidence: verified+cleared auto-use; snippet/unknown-license citation only', () => {
  assert.equal(assessSearchEvidence(good).autoUse, true)
  const snippet = assessSearchEvidence({ ...good, contentHash: null, verificationStatus: 'unverified' })
  assert.equal(snippet.autoUse, false)
  assert.equal(snippet.citationOnly, true)
  assert.equal(assessSearchEvidence({ ...good, usagePermission: 'unknown' }).autoUse, false)
  assert.equal(assessSearchEvidence({ ...good, usagePermission: 'prohibited' }).citationOnly, false)
  assert.equal(assessSearchEvidence({ ...good, attributionRequired: true }).autoUse, false)
})
test('v390 memory sync: project scope + user consent required, secrets blocked', () => {
  const consent = { consentId: 'c1', scope: 'project', projectId: 'p1', categories: ['render_result'], destinationProvider: 'mem', grantedBy: 'user', grantedAt: 1 }
  const record = { scope: 'project', projectId: 'p1', sourceLogId: 'l1', sourceContentHash: 'h', category: 'render_result', provider: 'mem' }
  assert.equal(assessMemorySync(record, consent).allow, true)
  assert.equal(assessMemorySync({ ...record, scope: 'global' }, consent).allow, false)
  assert.equal(assessMemorySync(record, { ...consent, grantedBy: 'planner' }).allow, false)
  assert.equal(assessMemorySync(record, { ...consent, revokedAt: 5 }).allow, false)
  assert.equal(assessMemorySync({ ...record, containsSecrets: true }, consent).allow, false)
  assert.equal(assessMemorySync(record, null).allow, false)
})
