// Backend loudness evidence gate (GPT round 3): sound-studio produces
// measurements; this validator independently decides compliance. Missing
// or unverifiable evidence is not_evaluated, never pass. First-pass
// loudnorm measurements are not proof of final-output compliance.
const isNum = v => typeof v === 'number' && Number.isFinite(v)

export const DEFAULT_LOUDNESS_PROFILE = Object.freeze({
  integratedLufs: -14, truePeakDbtp: -1, toleranceLufs: 1, toleranceDbtp: 0.1,
})

export function validateLoudnessEvidence(evidence, { expectedOutputHash = null, profile = DEFAULT_LOUDNESS_PROFILE } = {}) {
  const reasons = []
  if (!evidence || typeof evidence !== 'object') {
    return { status: 'not_evaluated', ok: false, reasons: ['no evidence'] }
  }
  const m = evidence.measurement || {}
  const v = evidence.verification || {}
  const passes = evidence.passes || {}
  if (!evidence.outputHash) reasons.push('missing outputHash')
  if (expectedOutputHash && evidence.outputHash !== expectedOutputHash) reasons.push('output hash mismatch')
  if (!passes.finalOutputVerified) reasons.push('final output not verified')
  if (m.status !== 'measured') reasons.push(`measurement status ${m.status || 'missing'}`)
  if (!isNum(m.integratedLufs)) reasons.push('missing integratedLufs')
  if (!isNum(m.truePeakDbtp)) reasons.push('missing truePeakDbtp')
  if (!isNum(m.sampleRate) || m.sampleRate <= 0) reasons.push('invalid sampleRate')
  if (!isNum(m.durationMs) || m.durationMs <= 0) reasons.push('invalid durationMs')
  if (v.method !== 'ebur128') reasons.push('verification method must be ebur128')
  if (!isNum(v.integratedLufs) || !isNum(v.truePeakDbtp)) reasons.push('incomplete verification measurement')
  if (reasons.length) return { status: 'not_evaluated', ok: false, reasons }
  const violations = []
  if (Math.abs(v.integratedLufs - profile.integratedLufs) > profile.toleranceLufs) {
    violations.push(`integratedLufs ${v.integratedLufs} outside ${profile.integratedLufs} ± ${profile.toleranceLufs}`)
  }
  if (v.truePeakDbtp > profile.truePeakDbtp + profile.toleranceDbtp) {
    violations.push(`truePeakDbtp ${v.truePeakDbtp} > ${profile.truePeakDbtp} dBTP`)
  }
  if (Math.abs(m.integratedLufs - v.integratedLufs) > 2) {
    violations.push('measurement/verification disagreement > 2 LU')
  }
  return violations.length
    ? { status: 'fail', ok: false, reasons: violations }
    : { status: 'pass', ok: true, reasons: [] }
}
