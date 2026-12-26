/**
 * Unified Evidence Trust Model (phase30 — public read/verify surface only).
 *
 * Security boundary & honest threat model:
 * - Public exports in this module NEVER seal, sign, or register evidence.
 *   `_sealRuntimeEvidence`, `_recordAudioAnalyzerEvidence`, and
 *   `_signAudioTokenInternal` are intentionally NOT exported here and are
 *   isolated in `lib/internal/evidence-seal.js` (blocked in `package.json` `exports`).
 * - Protected against: caller-supplied JSON/RPC payloads, MCP tool args, and
 *   callers of public APIs attempting to forge `trusted`, `trustLevel`, or
 *   tamper with an on-disk ledger (`DSH_AUDIO_EVIDENCE_LEDGER` is HMAC-verified).
 * - NOT protected against: arbitrary code running in the same Node.js V8 isolate
 *   with direct filesystem access to `lib/internal/*`.
 */

import {
  TRUST_LEVELS,
  isSealedTrusted,
  getAudioLedgerScope,
  getAudioLedgerIntegrity,
  isAudioLedgerSecretConfigured,
  verifyRuntimeAudioEvidence,
} from './internal/evidence-seal.js'

export {
  TRUST_LEVELS,
  getAudioLedgerScope,
  getAudioLedgerIntegrity,
  isAudioLedgerSecretConfigured,
  verifyRuntimeAudioEvidence,
}

export const EVIDENCE_THREAT_MODEL = Object.freeze({
  protects: [
    'caller-supplied JSON/RPC/MCP payloads claiming trusted or trustLevel=runtime-measured',
    'public consumers importing lib/evidence-trust.js or package exports',
    'tampered persisted audio ledger files (HMAC-SHA256 verified envelope)',
  ],
  doesNotProtect: [
    'arbitrary code executing in the same Node.js process/V8 isolate with filesystem access to lib/internal/*',
  ],
  ledgerScopeDefault: 'same-process',
  persistedLedgerEnv: 'DSH_AUDIO_EVIDENCE_LEDGER',
  secretEnv: 'DSH_AUDIO_EVIDENCE_SECRET',
  crossProcessRequirement: 'Both writer and reader processes MUST share the same DSH_AUDIO_EVIDENCE_SECRET when DSH_AUDIO_EVIDENCE_LEDGER is set; otherwise verify returns reason=secret-not-configured.',
})

export function wrapEvidence(payload = {}, {
  trustLevel = TRUST_LEVELS.UNVERIFIED,
  source = 'caller',
  reason = null,
} = {}) {
  // Public callers cannot self-promote to RUNTIME_MEASURED.
  const safeLevel = trustLevel === TRUST_LEVELS.RUNTIME_MEASURED
    ? TRUST_LEVELS.CALLER_SUPPLIED
    : (Object.values(TRUST_LEVELS).includes(trustLevel) ? trustLevel : TRUST_LEVELS.UNVERIFIED)
  return {
    ...(payload && typeof payload === 'object' ? payload : {}),
    trusted: false,
    verified: false,
    trustLevel: safeLevel,
    source: String(source || 'caller'),
    ...(reason !== null ? { trustReason: reason } : {}),
  }
}

export function isTrustedEvidence(ev) {
  return isSealedTrusted(ev)
}
