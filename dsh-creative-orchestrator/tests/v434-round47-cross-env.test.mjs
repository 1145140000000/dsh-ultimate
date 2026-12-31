// Round 47 cross-environment recovery reproducibility
// (GPT RB-47-01..18): evidence portability without
// qualification or authority portability. Second environment
// = separate tmpfs + separate node process replay.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  captureFsProfile, probeFilesystem, evaluateStoragePressure,
  buildFsQualification,
} from '../lib/fs-profile.js'
import { verifyFsQualification } from '../lib/fs-profile-verifier.js'
import {
  exportEvidencePackage, verifyPackageIntegrity, compareEnvironments,
  evaluateReplay, checkReproClaim, buildReproducibilityReport,
} from '../lib/cross-env-reproducibility.js'
import { verifyReproducibility }
  from '../lib/cross-env-reproducibility-verifier.js'

const here = dirname(fileURLToPath(import.meta.url))
const lib = n => pathToFileURL(join(here, '..', 'lib', n)).href

function sourcePackage() {
  const dir = mkdtempSync(join(here, '..', '..', '.r47-'))
  try {
    const profile = captureFsProfile(dir)
    const probes = probeFilesystem(dir, { otherDir: tmpdir() })
    const storageResults = [{ tier: 'S3', executed: true,
      noFalseCommit: true }]
    const claimed = buildFsQualification({ profile, probes,
      storage: evaluateStoragePressure(storageResults),
      concurrency: { isolated: true } })
    const raw = { profile, probes, storageResults,
      transactions: [{ id: 'tx1', bundleId: 'b1',
        classification: 'committed', independentlyVerified: true }],
      claimed }
    return { raw, dir }
  } catch (e) { rmSync(dir, { recursive: true, force: true }); throw e }
}

test('export completeness + hostile package rejection + integrity', () => {
  const { raw, dir } = sourcePackage()
  try {
    const exp = exportEvidencePackage(raw,
      { sourceEnvironment: 'overlay-workspace' })
    assert.equal(exp.ok, true)
    assert.equal(exp.package.qualificationTransfers, false)
    assert.equal(verifyPackageIntegrity(exp.package).ok, true)
    assert.equal(exportEvidencePackage({ profile: raw.profile }).ok, false)
    const hostile = exportEvidencePackage(
      { ...raw, claimed: { ...raw.claimed, hostAttested: true } })
    assert.equal(hostile.ok, false)
    assert.equal(hostile.code, 'hostile_package')
    const tampered = structuredClone(exp.package)
    tampered.sections.claimed.durabilityLabel = 'D3'
    assert.equal(verifyPackageIntegrity(tampered).ok, false)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('second-environment replay in separate process on tmpfs; unsupported monotonic', () => {
  const { raw, dir } = sourcePackage()
  const dest = mkdtempSync(join(tmpdir(), 'r47-dest-'))
  try {
    const exp = exportEvidencePackage(raw,
      { sourceEnvironment: 'overlay-workspace' })
    const pkgPath = join(dest, 'package.json')
    writeFileSync(pkgPath, JSON.stringify(exp.package))
    const script = `
      import { readFileSync } from 'node:fs'
      import { captureFsProfile } from '${lib('fs-profile.js')}'
      import { verifyFsQualification } from '${lib('fs-profile-verifier.js')}'
      const pkg = JSON.parse(readFileSync(process.argv[1], 'utf8'))
      const destProfile = captureFsProfile(process.argv[2])
      const verdict = verifyFsQualification({ ...pkg.sections })
      console.log(JSON.stringify({ destProfile, verdict }))`
    const out = execFileSync(process.execPath,
      ['--input-type=module', '-e', script, pkgPath, dest],
      { encoding: 'utf8' })
    const { destProfile, verdict } = JSON.parse(out.trim().split('\n').at(-1))
    assert.equal(destProfile.classification, 'P0_negative_control')
    assert.equal(verdict.verdict, 'verified')
    const replay = evaluateReplay({ pkg: exp.package,
      destinationVerdict: verdict, destinationProfile: destProfile })
    assert.equal(replay.verdict, 'reproduced')
    assert.equal(replay.commitAuthorityCreated, false)
    assert.equal(replay.recoveryExecuted, false)
    assert.equal(replay.qualificationTransfers, false)
    const comparison = compareEnvironments({
      source: { classification: raw.profile.classification,
        fsType: raw.profile.filesystem.fsType,
        durabilityCeiling: 'D0' },
      destination: { classification: destProfile.classification,
        fsType: 'tmpfs', durabilityCeiling: verdict.durabilityCeiling },
    })
    assert.equal(comparison.qualificationTransfers, false)
    assert.ok(comparison.differences.length > 0)
    const report = buildReproducibilityReport({ pkg: exp.package,
      replay, comparison, destinationEnvironment: 'tmpfs-child-process' })
    const v = verifyReproducibility(
      { pkg: exp.package, report, replay })
    assert.equal(v.verdict, 'verified', JSON.stringify(v.problems))
  } finally {
    rmSync(dir, { recursive: true, force: true })
    rmSync(dest, { recursive: true, force: true })
  }
})

test('replay never creates authority; forbidden claims; verifier independence', () => {
  for (const c of ['qualification transfers to new host',
    'recovery is safe', 'host attested', 'replay authorized commit',
    'unsupported profile now supported']) {
    assert.equal(checkReproClaim(c).allowed, false, c)
  }
  assert.equal(checkReproClaim(
    'evidence reproduced in second environment').allowed, true)
  const { raw, dir } = sourcePackage()
  try {
    const exp = exportEvidencePackage(raw)
    const bad = evaluateReplay({ pkg: exp.package,
      destinationVerdict: { verdict: 'rejected',
        durabilityCeiling: 'D0' },
      destinationProfile: { classification: 'unknown' } })
    assert.equal(bad.verdict, 'not_reproduced')
    assert.equal(bad.commitAuthorityCreated, false)
    const src = readFileSync(join(here, '..', 'lib',
      'cross-env-reproducibility-verifier.js'), 'utf8')
    assert.ok(!/from '\.\/cross-env/.test(src))
    assert.ok(!/from '\.\/fs-profile/.test(src))
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
