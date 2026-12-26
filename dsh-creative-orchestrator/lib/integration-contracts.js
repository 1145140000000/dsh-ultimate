/** Versioned cross-plugin handoff contracts. These validate payload shape, not plugin presence. */
export const INTEGRATION_CONTRACTS = Object.freeze([
  { id: 'media.asset', version: '1.0.0', owner: 'dsh-creative-orchestrator', required: ['assetId', 'kind', 'uri'], optional: ['sha256', 'durationSec', 'tags', 'license', 'sourceAssetIds'], consumers: ['dsh-drawai', 'llc-pv-skill'], purpose: '素材引用、来源、许可与可验证内容哈希' },
  { id: 'video.storyboard', version: '1.0.0', owner: 'dsh-creative-orchestrator', required: ['planId', 'fps', 'frameCount', 'shots'], optional: ['audioPlan', 'musicSections', 'styleProfile'], consumers: ['dsh-drawai', 'llc-pv-skill'], purpose: '分镜帧范围与镜头制作任务交接' },
  { id: 'render.job', version: '1.0.0', owner: 'dsh-creative-orchestrator', required: ['jobId', 'status', 'revision'], optional: ['outputPath', 'outputHash', 'checkpoint', 'rendererId'], consumers: ['dsh-drawai', 'llc-pv-skill'], purpose: '异步渲染任务、检查点和版本状态' },
  { id: 'quality.report', version: '1.0.0', owner: 'dsh-creative-orchestrator', required: ['schemaVersion', 'verdict', 'issues', 'coverageGaps'], optional: ['evidence', 'measurements', 'claims'], consumers: ['dsh-drawai', 'llc-pv-skill'], purpose: '量化 QA 证据与未覆盖检查项' },
])

export function listIntegrationContracts() {
  return INTEGRATION_CONTRACTS.map(item => ({ ...item, required: [...item.required], optional: [...item.optional], consumers: [...item.consumers] }))
}

export function validateIntegrationHandoff(contractId, payload) {
  const contract = INTEGRATION_CONTRACTS.find(item => item.id === contractId)
  if (!contract) return { ok: false, contractId, errors: ['unknown-contract'], available: INTEGRATION_CONTRACTS.map(item => item.id) }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { ok: false, contractId, contractVersion: contract.version, errors: ['payload-must-be-object'] }
  const errors = contract.required.filter(key => !Object.hasOwn(payload, key) || payload[key] === null || payload[key] === undefined)
  if (payload.schemaVersion !== undefined && contractId === 'quality.report' && payload.schemaVersion !== 1) errors.push('unsupported-quality-report-schema-version')
  if (payload.sha256 !== undefined && contractId === 'media.asset' && !/^[a-f0-9]{64}$/i.test(String(payload.sha256))) errors.push('invalid-sha256')
  if (payload.fps !== undefined && contractId === 'video.storyboard' && (!Number.isFinite(payload.fps) || payload.fps <= 0 || payload.fps > 240)) errors.push('invalid-fps')
  if (payload.frameCount !== undefined && contractId === 'video.storyboard' && (!Number.isSafeInteger(payload.frameCount) || payload.frameCount < 1)) errors.push('invalid-frame-count')
  if (payload.shots !== undefined && contractId === 'video.storyboard' && (!Array.isArray(payload.shots) || payload.shots.length > 1000)) errors.push('invalid-shots-array')
  if (contractId === 'media.asset') {
    if (payload.assetId !== undefined && (typeof payload.assetId !== 'string' || !payload.assetId.trim())) errors.push('invalid-asset-id')
    if (payload.kind !== undefined && !['video', 'image', 'audio', 'font', 'subtitle', 'project', 'document', 'model', 'unknown'].includes(payload.kind)) errors.push('invalid-asset-kind')
    if (payload.uri !== undefined && (typeof payload.uri !== 'string' || !payload.uri.trim() || payload.uri.length > 2048)) errors.push('invalid-asset-uri')
  }
  if (contractId === 'video.storyboard') {
    if (payload.planId !== undefined && typeof payload.planId !== 'string') errors.push('invalid-plan-id')
    if (payload.shots !== undefined && Array.isArray(payload.shots)) for (const [index, shot] of payload.shots.entries()) {
      if (!shot || !Number.isSafeInteger(shot.startFrame) || !Number.isSafeInteger(shot.endFrameExclusive) || shot.startFrame < 0 || shot.endFrameExclusive <= shot.startFrame) errors.push(`invalid-shot-frame-range:${index}`)
    }
  }
  if (contractId === 'render.job') {
    if (payload.status !== undefined && !['queued', 'running', 'checkpointed', 'completed', 'failed', 'cancelled'].includes(payload.status)) errors.push('invalid-render-job-status')
    if (payload.revision !== undefined && (!Number.isSafeInteger(payload.revision) || payload.revision < 1)) errors.push('invalid-render-job-revision')
  }
  if (contractId === 'quality.report') {
    if (payload.verdict !== undefined && !['pass', 'review-required', 'fail', 'incomplete'].includes(payload.verdict)) errors.push('invalid-quality-verdict')
    if (payload.issues !== undefined && !Array.isArray(payload.issues)) errors.push('invalid-quality-issues')
    if (payload.coverageGaps !== undefined && !Array.isArray(payload.coverageGaps)) errors.push('invalid-quality-coverage-gaps')
  }
  return { ok: errors.length === 0, contractId, contractVersion: contract.version, owner: contract.owner, errors, acceptedFields: [...contract.required, ...contract.optional], unknownFields: Object.keys(payload).filter(key => ![...contract.required, ...contract.optional].includes(key)), sideEffects: false }
}
