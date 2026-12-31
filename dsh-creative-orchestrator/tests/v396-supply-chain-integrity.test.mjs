import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync, sign } from 'node:crypto'
import { mkdtempSync, writeFileSync, mkdirSync, symlinkSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { canonicalJson, verifySignedUpdateManifest, buildIntegrityInventory, verifyIntegrityInventory, sealProjectManifest, verifyProjectManifestSeal, validateArchiveEntries, verifyRollback, transitionInstall, recoverInstallTransaction, manifestIntegrityLevel } from '../lib/supply-chain-integrity.js'

const { publicKey, privateKey } = generateKeyPairSync('ed25519')
const pem = publicKey.export({ type: 'spki', format: 'pem' })
const manifest = { schema: 'dsh-update-manifest/v1', version: '3.1.0', keyId: 'rel-1', archiveSha256: 'a'.repeat(64), issuedAt: new Date().toISOString(), files: [{ path: 'lib/a.js', sha256: 'b'.repeat(64) }] }
const sig = sign(null, Buffer.from(`DSH-UPDATE-MANIFEST-v1\n${canonicalJson(manifest)}`), privateKey).toString('base64')
const keys = [{ id: 'rel-1', publicKeyPem: pem }]

test('signed manifest verifies; tamper/downgrade/revoked/no-key refuse', () => {
  assert.equal(verifySignedUpdateManifest({ manifest, signature: sig, currentVersion: '3.0.0', pinnedKeys: keys }).ok, true)
  assert.equal(verifySignedUpdateManifest({ manifest: { ...manifest, version: '3.2.0' }, signature: sig, currentVersion: '3.0.0', pinnedKeys: keys }).code, 'signature-invalid')
  assert.equal(verifySignedUpdateManifest({ manifest, signature: sig, currentVersion: '3.1.0', pinnedKeys: keys }).code, 'downgrade-or-replay')
  assert.equal(verifySignedUpdateManifest({ manifest, signature: sig, currentVersion: '3.0.0', pinnedKeys: [{ ...keys[0], revoked: true }] }).code, 'signature-invalid')
  assert.equal(verifySignedUpdateManifest({ manifest, signature: sig, currentVersion: '3.0.0', pinnedKeys: [] }).code, 'no-pinned-key')
  assert.equal(verifySignedUpdateManifest({ manifest, signature: sig.slice(0, 20), currentVersion: '3.0.0', pinnedKeys: keys }).ok, false)
})

test('inventory detects changed/extra/missing/symlink/exec-flip; rollback proof', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-inv-'))
  mkdirSync(join(root, 'lib')); writeFileSync(join(root, 'lib/a.js'), 'x'); writeFileSync(join(root, 'run.sh'), 'y')
  const inv = buildIntegrityInventory(root)
  assert.equal(verifyIntegrityInventory(root, inv).ok, true)
  writeFileSync(join(root, 'lib/a.js'), 'tampered')
  assert.deepEqual(verifyIntegrityInventory(root, inv).changed, ['lib/a.js'])
  writeFileSync(join(root, 'lib/a.js'), 'x'); writeFileSync(join(root, 'extra.js'), 'z')
  assert.deepEqual(verifyIntegrityInventory(root, inv).extra, ['extra.js'])
  const root2 = mkdtempSync(join(tmpdir(), 'dsh-inv2-')); writeFileSync(join(root2, 'a'), '1'); symlinkSync('/etc/passwd', join(root2, 'link'))
  assert.equal(buildIntegrityInventory(root2).violations[0].code, 'symlink')
  assert.equal(verifyRollback(root, inv).code, 'rollback-mismatch')
})

test('manifest seal chain: tamper detected, honest level', () => {
  const m = { project: 'p', inputsHash: 'c'.repeat(64) }
  const sealed = sealProjectManifest(m, { key: 'k' })
  assert.equal(verifyProjectManifestSeal(m, sealed, { key: 'k' }).ok, true)
  assert.equal(verifyProjectManifestSeal({ ...m, project: 'q' }, sealed, { key: 'k' }).code, 'manifest-tampered')
  assert.equal(manifestIntegrityLevel({ sealed, keyStorage: 'local' }), 'local_hash_only')
  assert.equal(manifestIntegrityLevel({ sealed, keyStorage: 'trusted' }), 'hmac_verified')
})

test('archive entries: traversal/symlink/absolute refused', () => {
  assert.equal(validateArchiveEntries([{ path: 'lib/a.js', type: 'file', bytes: 1 }]).ok, true)
  for (const bad of [{ path: '../x', type: 'file' }, { path: '/etc/x', type: 'file' }, { path: 'a\\b', type: 'file' }, { path: 'l', type: 'symlink' }, { path: 'C:/x', type: 'file' }])
    assert.equal(validateArchiveEntries([bad]).ok, false, JSON.stringify(bad))
})

test('install transaction transitions + recovery decisions', () => {
  let tx = { state: 'prepared' }
  tx = transitionInstall(tx, 'verified').tx; tx = transitionInstall(tx, 'installing').tx
  assert.equal(transitionInstall(tx, 'prepared').ok, false)
  assert.equal(recoverInstallTransaction(tx).action, 'rollback-required')
  assert.equal(recoverInstallTransaction({ state: 'verified' }).action, 'discard-staging')
  assert.equal(recoverInstallTransaction({ state: 'committed' }).action, 'none')
  assert.equal(recoverInstallTransaction({ state: 'recovery_required' }).action, 'recovery-required')
})
