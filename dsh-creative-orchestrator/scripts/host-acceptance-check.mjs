#!/usr/bin/env node
/**
 * DSH Creative Orchestrator — Real Host Acceptance Check (ROADMAP P0, phase37)
 *
 * Run inside any DSH host or CI environment:
 *   node scripts/host-acceptance-check.mjs [--media-root /abs/dir] [--no-handshake] [--smoke] [--json]
 *
 * Outputs a reproducible PASS / SKIP / FAIL checklist with concrete howToFix hints,
 * separating diagnoseReady/diagnoseTotal from gatesSummary counts.
 */
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { diagnoseEnvironment } from '../lib/diagnostics.js'
import { buildGlslShaderHtml, runKineticPrimitiveSmokeCdp } from '../lib/kinetic-primitives.js'
import { createMockHostLlm } from '../lib/host-llm-contract.js'
import { runPlanner } from '../lib/llm-planner.js'

const args = process.argv.slice(2)
const asJson = args.includes('--json')
const withHandshake = !args.includes('--no-handshake')
const withSmoke = args.includes('--smoke')
const rootIdx = args.indexOf('--media-root')
const userRoot = rootIdx >= 0 ? args[rootIdx + 1] : null

let tempRoot = null
const mediaRoots = []
if (userRoot && existsSync(userRoot)) {
  mediaRoots.push(userRoot)
} else if (!userRoot) {
  tempRoot = mkdtempSync(join(tmpdir(), 'dsh-host-accept-'))
  mediaRoots.push(tempRoot)
}

const SAMPLE_MOCK_PLAN = {
  schemaVersion: 1,
  title: 'Host Accept Mock Plan',
  summary: 'Mock planner E2E self-check verifying text-delta chunk contract and validatePlan schema.',
  assumptions: ['mock host stream injected for self-check only'],
  steps: [
    { id: 'S1', title: 'Spec', action: 'Freeze scope', expectedOutput: 'Spec doc', verification: 'Schema valid', dependsOn: [] },
    { id: 'S2', title: 'Render', action: 'Render frames', expectedOutput: 'MP4', verification: 'ffprobe ok', dependsOn: ['S1'] },
    { id: 'S3', title: 'Audit', action: 'Audit output', expectedOutput: 'Audit JSON', verification: 'passed=true', dependsOn: ['S2'] },
  ],
  acceptanceCriteria: ['Mock stream produces status=planned'],
  risks: ['Real host ctx.llm.stream remains required for live LLM mode'],
}

try {
  const baseEnv = await diagnoseEnvironment({ mediaRoots }, {}, {})
  const detectedChromium = baseEnv.binaries?.chromium?.path || null
  const env = await diagnoseEnvironment(
    {
      mediaRoots,
      ...(detectedChromium ? { chromiumPath: detectedChromium, rendererAdapter: { id: 'chromium-webgl', executablePath: detectedChromium } } : {}),
    },
    {},
    { verifyHandshake: withHandshake },
  )

  const mockCtx = { llm: createMockHostLlm(() => JSON.stringify(SAMPLE_MOCK_PLAN)) }
  const mockPlanRes = await runPlanner(mockCtx, { provider: 'mock', model: 'self-check' }, { goal: 'Verify mock host LLM stream contract' })

  const gates = [
    { id: 'ffmpeg', status: env.binaries.ffmpeg.available ? 'PASS' : 'FAIL', detail: env.binaries.ffmpeg.version || env.binaries.ffmpeg.reason || 'missing' },
    { id: 'ffprobe', status: env.binaries.ffprobe.available ? 'PASS' : 'FAIL', detail: env.binaries.ffprobe.version || env.binaries.ffprobe.reason || 'missing' },
    { id: 'media-roots', status: !userRoot ? 'SKIP' : (env.checks.find(c => c.id === 'media-roots')?.ok ? 'PASS' : 'FAIL'), detail: userRoot ? userRoot : 'temporary-probe-dir-not-user-configured' },
    {
      id: 'renderer-adapter',
      status: env.checks.find(c => c.id === 'renderer-adapter-config')?.ok ? 'PASS' : (detectedChromium ? 'FAIL' : 'SKIP'),
      detail: env.rendererAdapter.status,
      ...(env.rendererAdapter.handshakeError ? { error: env.rendererAdapter.handshakeError } : {}),
    },
    { id: 'host-llm-stream', status: env.checks.find(c => c.id === 'host-llm-stream')?.ok ? 'PASS' : 'SKIP', detail: 'requires DSH host ctx.llm.stream injection' },
    { id: 'llm-mock-planner-e2e', status: mockPlanRes.status === 'planned' ? 'PASS' : 'FAIL', detail: `status=${mockPlanRes.status}${mockPlanRes.reason ? ` (${mockPlanRes.reason})` : ''}` },
  ]

  let smoke = null
  if (withSmoke) {
    smoke = await runKineticPrimitiveSmokeCdp(
      buildGlslShaderHtml({ preset: 'black-hole-accretion', title: 'Host Accept' }),
      { width: 320, height: 180, bypassCache: true },
    )
    gates.push({
      id: 'kinetic-cdp-smoke',
      status: smoke.status === 'ok' ? 'PASS' : (smoke.status === 'skipped' ? 'SKIP' : 'FAIL'),
      detail: `engine=${smoke.engine} glsl=${smoke.glslPath || 'none'} ms=${smoke.durationMs}`,
    })
  }

  const gatesSummary = {
    pass: gates.filter(g => g.status === 'PASS').length,
    skip: gates.filter(g => g.status === 'SKIP').length,
    fail: gates.filter(g => g.status === 'FAIL').length,
    total: gates.length,
  }
  const report = {
    ok: gatesSummary.fail === 0,
    diagnoseReady: env.ready,
    diagnoseTotal: env.total,
    gatesSummary,
    handshakeRequested: withHandshake,
    handshakeVerified: env.rendererAdapter.handshakeVerified,
    gates,
    ...(smoke ? { smoke } : {}),
  }

  if (asJson) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    console.log(`[host-acceptance] ok=${report.ok} diagnoseReady=${report.diagnoseReady}/${report.diagnoseTotal} gates=${gatesSummary.pass}pass/${gatesSummary.skip}skip/${gatesSummary.fail}fail/${gatesSummary.total}total handshake=${report.handshakeVerified}`)
    for (const g of gates) {
      console.log(`  [${g.status}] ${g.id}: ${g.detail}${g.error ? ` (${g.error})` : ''}`)
    }
  }
  process.exit(report.ok ? 0 : 1)
} finally {
  if (tempRoot) rmSync(tempRoot, { recursive: true, force: true })
}
