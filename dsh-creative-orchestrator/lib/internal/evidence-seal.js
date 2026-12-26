/**
 * INTERNAL ONLY — NOT exported in package.json `exports` and NOT re-exported
 * from `lib/evidence-trust.js`.
 *
 * Threat model (explicit, honest):
 * - Enforced boundary: public API callers, MCP tool JSON payloads, and
 *   consumers importing `dsh-ultimate-creative-orchestrator` or
 *   `lib/evidence-trust.js` CANNOT call seal/register/sign helpers, CANNOT
 *   self-promote `trustLevel` / `trusted`, and CANNOT tamper with a persisted
 *   HMAC-protected ledger without detection.
 * - NOT enforced in-process: arbitrary JavaScript running inside the same
 *   Node.js V8 isolate with direct filesystem access to `lib/internal/*`.
 *   Defending against hostile same-process code requires a separate OS process
 *   / worker boundary with isolated secrets.
 */

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'

export const TRUST_LEVELS = Object.freeze({
  RUNTIME_MEASURED: 'runtime-measured',
  CALLER_SUPPLIED: 'caller-supplied',
  UNVERIFIED: 'unverified',
})

// Module-private WeakSet — impossible to spoof via object literals.
const _TRUSTED_OBJECTS = new WeakSet()

export function _sealRuntimeEvidence(payload = {}, { source = 'runtime', reason = null } = {}) {
  const sealed = {
    ...(payload && typeof payload === 'object' ? payload : {}),
    trusted: true,
    verified: true,
    trustLevel: TRUST_LEVELS.RUNTIME_MEASURED,
    source: String(source || 'runtime'),
    ...(reason !== null ? { trustReason: reason } : {}),
  }
  _TRUSTED_OBJECTS.add(sealed)
  return sealed
}

export function isSealedTrusted(ev) {
  return Boolean(ev && typeof ev === 'object' && _TRUSTED_OBJECTS.has(ev))
}

const _FALLBACK_PROCESS_SECRET = randomBytes(32).toString('hex')
function _hasExplicitSecret() {
  return Boolean(process.env.DSH_AUDIO_EVIDENCE_SECRET && process.env.DSH_AUDIO_EVIDENCE_SECRET.trim())
}
function _getSecret() {
  return _hasExplicitSecret() ? process.env.DSH_AUDIO_EVIDENCE_SECRET.trim() : _FALLBACK_PROCESS_SECRET
}
const _issuedAudioLedger = new Map() // token -> { bpm, source, durationSec, contentHash, issuedAtMs }
let _ledgerIntegrity = 'unconfigured' // 'unconfigured' | 'missing' | 'secret-not-configured' | 'ok' | 'tampered'

function _getLedgerPath() {
  const p = process.env.DSH_AUDIO_EVIDENCE_LEDGER
  return (typeof p === 'string' && p.trim()) ? p.trim() : null
}

export function getAudioLedgerScope() {
  return _getLedgerPath() ? 'persisted-file' : 'same-process'
}

export function getAudioLedgerIntegrity() {
  if (!_getLedgerPath()) return 'unconfigured'
  if (!_hasExplicitSecret()) return 'secret-not-configured'
  return _ledgerIntegrity
}

export function isAudioLedgerSecretConfigured() {
  return _hasExplicitSecret()
}

function _canonicalizeEntries(entriesObj) {
  const sorted = {}
  for (const k of Object.keys(entriesObj).sort()) {
    const v = entriesObj[k]
    if (!v || typeof v !== 'object') continue
    sorted[k] = {
      bpm: Number(v.bpm),
      source: String(v.source || ''),
      durationSec: Number(v.durationSec),
      contentHash: String(v.contentHash || '').toLowerCase(),
      issuedAtMs: Number(v.issuedAtMs || 0),
    }
  }
  return JSON.stringify(sorted)
}

function _computeLedgerMac(entriesObj) {
  return createHmac('sha256', _getSecret())
    .update(_canonicalizeEntries(entriesObj))
    .digest('hex')
}

function _loadPersistedLedger() {
  const p = _getLedgerPath()
  if (!p) {
    _ledgerIntegrity = 'unconfigured'
    return { ok: true, integrity: 'unconfigured' }
  }
  if (!existsSync(p)) {
    _ledgerIntegrity = _hasExplicitSecret() ? 'missing' : 'secret-not-configured'
    return { ok: true, integrity: _ledgerIntegrity }
  }
  if (!_hasExplicitSecret()) {
    _ledgerIntegrity = 'secret-not-configured'
    return { ok: false, integrity: 'secret-not-configured', reason: 'secret-not-configured' }
  }
  try {
    const raw = JSON.parse(readFileSync(p, 'utf8'))
    if (!raw || typeof raw !== 'object' || raw.version !== 1 || !raw.entries || typeof raw.entries !== 'object' || typeof raw.mac !== 'string') {
      _ledgerIntegrity = 'tampered'
      return { ok: false, integrity: 'tampered', reason: 'ledger-integrity-tampered' }
    }
    const expectedMac = _computeLedgerMac(raw.entries)
    const a = Buffer.from(raw.mac, 'utf8')
    const b = Buffer.from(expectedMac, 'utf8')
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      _ledgerIntegrity = 'tampered'
      return { ok: false, integrity: 'tampered', reason: 'ledger-integrity-tampered' }
    }
    for (const [k, v] of Object.entries(raw.entries)) {
      if (!_issuedAudioLedger.has(k) && v && typeof v === 'object') {
        _issuedAudioLedger.set(k, v)
      }
    }
    _ledgerIntegrity = 'ok'
    return { ok: true, integrity: 'ok' }
  } catch {
    _ledgerIntegrity = 'tampered'
    return { ok: false, integrity: 'tampered', reason: 'ledger-integrity-tampered' }
  }
}

function _savePersistedLedger() {
  const p = _getLedgerPath()
  if (!p) return
  try {
    const entries = {}
    for (const [k, v] of _issuedAudioLedger.entries()) entries[k] = v
    const mac = _computeLedgerMac(entries)
    const envelope = { version: 1, entries, mac }
    const tmp = `${p}.tmp-${process.pid}`
    writeFileSync(tmp, JSON.stringify(envelope), 'utf8')
    renameSync(tmp, p)
    _ledgerIntegrity = 'ok'
  } catch { /* best-effort persistence */ }
}

export function _signAudioTokenInternal({ bpm, source = 'audio-analyzer', durationSec = 0, contentHash = '' } = {}) {
  const payload = `${Number(bpm).toFixed(2)}|${String(source)}|${Number(durationSec).toFixed(2)}|${String(contentHash || '')}`
  const sig = createHmac('sha256', _getSecret()).update(payload).digest('hex').slice(0, 24)
  return `aev_hmac_${sig}`
}

export function _recordAudioAnalyzerEvidence({ bpm, source = 'audio-analyzer', durationSec = 0, contentHash = '' } = {}) {
  // Require a valid 64-char SHA-256 hex digest from real audio bytes.
  if (typeof contentHash !== 'string' || !/^[0-9a-f]{64}$/i.test(contentHash)) {
    throw new Error('AUDIO_EVIDENCE_CONTENT_HASH_REQUIRED')
  }
  _loadPersistedLedger()
  const token = _signAudioTokenInternal({ bpm, source, durationSec, contentHash })
  _issuedAudioLedger.set(token, {
    bpm: Number(bpm),
    source: String(source),
    durationSec: Number(durationSec),
    contentHash: String(contentHash).toLowerCase(),
    issuedAtMs: Date.now(),
  })
  _savePersistedLedger()
  return token
}

export function verifyRuntimeAudioEvidence(token, { bpm, source = 'audio-analyzer', durationSec = 0, contentHash = '' } = {}) {
  if (typeof token !== 'string' || !token.startsWith('aev_hmac_')) {
    return { ok: false, reason: 'missing-or-malformed-token', ledgerScope: getAudioLedgerScope(), ledgerIntegrity: getAudioLedgerIntegrity() }
  }
  const loadStatus = _loadPersistedLedger()
  if (!loadStatus.ok) {
    if (loadStatus.reason === 'secret-not-configured') {
      return { ok: false, reason: 'secret-not-configured', ledgerScope: getAudioLedgerScope(), ledgerIntegrity: 'secret-not-configured', secretConfigured: false, ledgerTampered: false }
    }
    return { ok: false, reason: 'ledger-integrity-tampered', ledgerScope: getAudioLedgerScope(), ledgerIntegrity: 'tampered', secretConfigured: _hasExplicitSecret(), ledgerTampered: true }
  }
  const entry = _issuedAudioLedger.get(token)
  if (!entry) {
    return { ok: false, reason: 'token-not-in-runtime-ledger', ledgerScope: getAudioLedgerScope(), ledgerIntegrity: getAudioLedgerIntegrity() }
  }
  const expected = _signAudioTokenInternal({
    bpm: entry.bpm,
    source: entry.source,
    durationSec: entry.durationSec,
    contentHash: entry.contentHash,
  })
  const a = Buffer.from(token, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, reason: 'invalid-hmac-signature', ledgerScope: getAudioLedgerScope(), ledgerIntegrity: getAudioLedgerIntegrity() }
  }
  if (!Number.isFinite(Number(bpm)) || Math.abs(Number(bpm) - entry.bpm) > 1.5) {
    return { ok: false, reason: 'bpm-mismatch', ledgerScope: getAudioLedgerScope(), ledgerIntegrity: getAudioLedgerIntegrity() }
  }
  if (!Number.isFinite(Number(durationSec)) || Math.abs(Number(durationSec) - entry.durationSec) > 0.5) {
    return { ok: false, reason: 'duration-mismatch', ledgerScope: getAudioLedgerScope(), ledgerIntegrity: getAudioLedgerIntegrity() }
  }
  return { ok: true, entry, ledgerScope: getAudioLedgerScope(), ledgerIntegrity: getAudioLedgerIntegrity() }
}
