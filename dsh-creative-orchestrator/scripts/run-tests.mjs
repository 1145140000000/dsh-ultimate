#!/usr/bin/env node
/**
 * Fixed, reproducible test entry point (phase28).
 * Usage:
 *   node scripts/run-tests.mjs core   # 18 fixed core regression + E2E suites
 *   node scripts/run-tests.mjs e2e    # end-to-end closed loop only
 *   node scripts/run-tests.mjs all    # every tests/*.test.mjs file
 */
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

export const CORE_TEST_FILES = [
  'tests/e2e-closed-loop.test.mjs',
  'tests/phase41-rule-of-six-and-review.test.mjs',
  'tests/phase40-animation-principles.test.mjs',
  'tests/phase39-decouple-planner.test.mjs',
  'tests/phase38-final-closeout.test.mjs',
  'tests/phase37-llm-e2e.test.mjs',
  'tests/phase36-cleanup-and-host.test.mjs',
  'tests/phase35-tools-and-handshake.test.mjs',
  'tests/phase34-fixes.test.mjs',
  'tests/phase33-manifest-and-gates.test.mjs',
  'tests/phase32-binding-and-host.test.mjs',
  'tests/phase31-final.test.mjs',
  'tests/phase30-security-and-e2e.test.mjs',
  'tests/phase29-trust-sealed.test.mjs',
  'tests/phase28-trust-and-e2e.test.mjs',
  'tests/phase27-hardening.test.mjs',
  'tests/phase26-hardening.test.mjs',
  'tests/phase25-hardening.test.mjs',
  'tests/phase24-audit-and-director-fixes.test.mjs',
  'tests/phase23-verification-fixes.test.mjs',
  'tests/phase20-blender-exr-resume-bake.test.mjs',
  'tests/asset-token-gate.test.mjs',
  'tests/director.test.mjs',
  'tests/sequence-templates-entropy.test.mjs',
  'tests/studio-6-upgrades.test.mjs',
  'tests/scene-bundler-and-pipeline.test.mjs',
  'tests/handwritten-notes-upgrades.test.mjs',
  'tests/visual-regression-gate.test.mjs',
  'tests/threejs-renderer.test.mjs',
  'tests/audio-analyzer.test.mjs',
  'tests/p0-tool-registration.test.mjs',
]

const mode = process.argv[2] || 'core'
let files
if (mode === 'e2e') {
  files = ['tests/e2e-closed-loop.test.mjs']
} else if (mode === 'all') {
  files = readdirSync('tests').filter(f => f.endsWith('.test.mjs')).sort().map(f => join('tests', f))
} else {
  files = CORE_TEST_FILES
}

console.log(`[run-tests] mode=${mode} files=${files.length}`)
for (const f of files) console.log(`  - ${f}`)
const res = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' })
process.exit(res.status ?? 1)
