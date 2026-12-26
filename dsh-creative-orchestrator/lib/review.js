const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const nonEmpty = value => typeof value === 'string' && value.trim().length > 0
const finite = value => typeof value === 'number' && Number.isFinite(value)
const SHA256 = /^[a-f0-9]{64}$/i

function readRange(value, label, errors) {
  if (!Array.isArray(value) || value.length !== 2 || !value.every(finite) || value[0] >= value[1]) {
    errors.push(`${label}:invalid-half-open-range`)
    return null
  }
  return value
}

export function rangesCover(windows, target) {
  if (!Array.isArray(windows) || !target) return false
  const normalized = []
  for (const window of windows) {
    if (!Array.isArray(window) || window.length !== 2 || !window.every(finite) || window[0] >= window[1]) return false
    normalized.push(window)
  }
  normalized.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  let cursor = target[0]
  for (const [start, end] of normalized) {
    if (end <= cursor) continue
    if (start > cursor + 1e-9) return false
    cursor = Math.max(cursor, end)
    if (cursor >= target[1] - 1e-9) return true
  }
  return false
}

function safeProjectRelativePath(path) {
  if (!nonEmpty(path) || path.length > 1000 || path.includes('\0')) return false
  const normalized = path.replace(/\\/g, '/')
  if (normalized.startsWith('/') || /^[a-z]:/i.test(normalized) || normalized.startsWith('//')) return false
  return normalized.split('/').every(part => part && part !== '.' && part !== '..')
}

function validateEvidence(evidence, roundNo, errors) {
  if (!Array.isArray(evidence)) {
    errors.push(`round-${roundNo}:evidence-missing`)
    return
  }
  const roles = new Set()
  for (const [index, item] of evidence.entries()) {
    if (!isRecord(item)) {
      errors.push(`round-${roundNo}:evidence-${index}-invalid`)
      continue
    }
    if (!['reference', 'output', 'manifest', 'technical', 'audio', 'visual'].includes(item.role)) errors.push(`round-${roundNo}:evidence-${index}-invalid-role`)
    if (!safeProjectRelativePath(item.path)) errors.push(`round-${roundNo}:evidence-${index}-unsafe-path`)
    if (!SHA256.test(item.sha256 || '')) errors.push(`round-${roundNo}:evidence-${index}-invalid-sha256`)
    const allowed = item.role === 'manifest' || item.role === 'technical' ? ['measured', 'viewed'] : ['viewed']
    if (!allowed.includes(item.state)) errors.push(`round-${roundNo}:evidence-${index}-not-verified`)
    if (allowed.includes(item.state)) roles.add(item.role)
  }
  for (const required of ['reference', 'output', 'manifest']) {
    if (!roles.has(required)) errors.push(`round-${roundNo}:evidence-role-missing:${required}`)
  }
}

export function validateReviewRecord(record = {}) {
  const errors = []
  if (!isRecord(record) || record.schemaVersion !== 1) return {
    declarationConsistent: false,
    releaseEligible: false,
    errors: ['invalid-review-record-or-schema-version'],
    disclaimer: '只检查审查记录声明、范围、版本与证据元数据的一致性；不能证明真实观看、视觉正确或用户实际授权。',
  }

  const referenceRange = readRange(record.referenceRange, 'referenceRange', errors)
  const segmentRange = readRange(record.segmentRange, 'segmentRange', errors)
  if (referenceRange && segmentRange && (segmentRange[0] < referenceRange[0] || segmentRange[1] > referenceRange[1])) {
    errors.push('segmentRange-outside-referenceRange')
  }
  const latest = record.latestRender
  if (!isRecord(latest) || !nonEmpty(latest.version) || !SHA256.test(latest.sha256 || '')) errors.push('latest-render-version-or-sha256-missing')
  const shotIds = record.shotIds
  if (!Array.isArray(shotIds) || shotIds.length < 1 || shotIds.length > 200 || shotIds.some(id => !nonEmpty(id))) errors.push('shotIds-invalid')
  const expectedShots = Array.isArray(shotIds) ? shotIds : []
  if (new Set(expectedShots).size !== expectedShots.length) errors.push('shotIds-duplicate')

  if (!Array.isArray(record.rounds) || record.rounds.length !== 3) {
    errors.push('exactly-three-review-rounds-required')
  } else {
    for (let index = 0; index < 3; index++) {
      const number = index + 1
      const round = record.rounds[index]
      const prefix = `round-${number}`
      if (!isRecord(round)) {
        errors.push(`${prefix}:invalid-record`)
        continue
      }
      if (round.number !== number) errors.push(`${prefix}:wrong-order`)
      if (round.status !== 'passed') errors.push(`${prefix}:not-passed`)
      if (!nonEmpty(round.referenceInvocation)) errors.push(`${prefix}:reference-invocation-missing`)
      if (latest?.version && round.outputVersion !== latest.version) errors.push(`${prefix}:stale-output-version`)
      if (referenceRange && !rangesCover(round.referenceViewedRanges, referenceRange)) errors.push(`${prefix}:reference-coverage-gap`)
      if (segmentRange && !rangesCover(round.outputViewedRanges, segmentRange)) errors.push(`${prefix}:output-coverage-gap`)
      if (!Array.isArray(round.shotIds) || round.shotIds.length !== expectedShots.length || new Set(round.shotIds).size !== round.shotIds.length || expectedShots.some(id => !round.shotIds.includes(id))) {
        errors.push(`${prefix}:shot-coverage-incomplete-or-duplicate`)
      }
      if (!Array.isArray(round.issues)) {
        errors.push(`${prefix}:complete-issue-list-missing`)
      } else {
        const issueIds = new Set()
        for (const issue of round.issues) {
          if (!isRecord(issue) || !nonEmpty(issue.id)) {
            errors.push(`${prefix}:invalid-issue`)
            continue
          }
          if (issueIds.has(issue.id)) errors.push(`${prefix}:duplicate-issue-id`)
          issueIds.add(issue.id)
          if (!['closed', 'accepted_difference'].includes(issue.status)) errors.push(`${prefix}:unresolved-issue:${issue.id}`)
          if (issue.status === 'accepted_difference' && !nonEmpty(issue.authorization)) errors.push(`${prefix}:accepted-difference-without-authorization:${issue.id}`)
        }
        if (round.issues.length && !isRecord(round.regressionEvidence)) errors.push(`${prefix}:regression-evidence-missing`)
      }
      validateEvidence(round.evidence, number, errors)
      if (isRecord(round.regressionEvidence)) {
        if (!safeProjectRelativePath(round.regressionEvidence.path) || !SHA256.test(round.regressionEvidence.sha256 || '') || !['viewed', 'measured'].includes(round.regressionEvidence.state)) {
          errors.push(`${prefix}:regression-evidence-invalid`)
        }
      }
    }
  }

  const accepted = isRecord(record.userAcceptance)
    && record.userAcceptance.status === 'accepted'
    && nonEmpty(record.userAcceptance.quote)
    && latest?.version
    && record.userAcceptance.renderVersion === latest.version
  if (record.userAcceptance?.status === 'accepted' && !accepted) errors.push('user-acceptance-not-bound-to-latest-render')
  const declarationConsistent = errors.length === 0
  return {
    declarationConsistent,
    releaseEligible: declarationConsistent && accepted,
    userAcceptance: accepted ? 'accepted-for-latest-render' : 'pending-or-not-version-bound',
    latestRenderVersion: latest?.version || null,
    shotCount: expectedShots.length,
    roundCount: Array.isArray(record.rounds) ? record.rounds.length : 0,
    errors,
    disclaimer: '只检查审查记录声明、范围、版本与证据元数据的一致性；不能证明真实观看、视觉正确、完整问题集未被遗漏或用户实际授权。releaseEligible 仅表示记录声明具备发布门禁所需字段，最终仍需真实宿主与用户验收。',
  }
}
