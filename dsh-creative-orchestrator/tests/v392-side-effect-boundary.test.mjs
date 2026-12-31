import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runWithExecutionContext, assertRenderSideEffect, revokeAuthorization, sideEffectAudit, issueAuthorization } from '../lib/execution-context.js'
import { classifyProcessCommand, runProcess } from '../lib/process-supervisor.js'

// Every module that can spawn a subprocess must be classified here with a
// reason. A new spawn site fails this test until it is audited: render
// paths must cross assertRenderSideEffect (executor / process-supervisor),
// probe/analysis paths are explicitly non-render.
const SPAWN_CLASSIFICATION = {
  'audio-analyzer.js': 'probe: ffmpeg loudness/silence analysis, no render output',
  'audio-waveform.js': 'probe: waveform extraction',
  'chromium-webgl-renderer.js': 'render: frame capture inside executor-authorized tool handlers',
  'diagnostics.js': 'probe: version/availability checks',
  'edge-tts-synth.js': 'render-adjacent: TTS synthesis inside gated tool handlers',
  'external-runtime.js': 'render-adjacent: external tool runtime inside gated handlers',
  'frame-capture-runner.js': 'render: capture inside executor-authorized handlers',
  'frame-pixel-audit.js': 'probe: pixel audit of existing frames',
  'github-updater.js': 'probe: git/gh version queries',
  'kinetic-primitives.js': 'probe: ffmpeg capability checks',
  'media-inspector.js': 'probe: ffprobe media inspection',
  'media-sources.js': 'probe: source probing',
  'media-toolkit.js': 'render-adjacent: media transforms inside gated handlers',
  'multi-ai-loop.js': 'other: AI CLI orchestration, not rendering',
  'multi-ai-webchannel.js': 'other: AI web channel helper',
  'process-supervisor.js': 'render: central spawn boundary, asserts authorization for render commands',
  'worker-enforcement.js': 'other: hostile-worker enforcement boundary, coordinator-internal spawn with uid separation/prlimit/group kill, never tool-callable (round 42)',
  'contention-qualification.js': 'probe: ptrace feasibility assessment spawns a bounded python3 attach probe on its own child only, no enforcement (round 44)',
  'production-commit.js': 'probe: ffmpeg frame extraction for pixel verification of committed artifact',
  'visual-realization.js': 'probe: ffmpeg/ffprobe frame extraction from committed artifact for visual verification, no shell',
  'timeline-realization.js': 'probe: ffmpeg whole-artifact frame scan of committed artifact for timeline verification, no shell',
  'transition-realization.js': 'probe: ffmpeg frame scan of committed artifact for transition/continuity verification, no shell',
  'production-manifest.js': 'probe: ffprobe final-media verification',
  'reel-pipeline.js': 'probe: ffprobe checks in pipeline',
  'see-through-bridge.js': 'render-adjacent: bridge inside gated handlers',
  'sequence-composer.js': 'probe: ffmpeg capability checks',
  'studio-doctor.js': 'probe: environment diagnostics',
  'effectcraft-job-manager.js': 'render: EffectCraft CLI serial job queue, argument array no shell, timeout kill-group',
  'render-thumbnail.js': 'probe: ffmpeg first-frame thumbnail extraction from finished render artifact, argument array no shell (round 79)',
  'asset-generation-pipeline.js': 'probe: ffmpeg layer derivation (lineart/watercolor/cutout) from acquired real asset, argument array no shell',
  'blender-authoring.js': 'render: Blender headless authoring render from declarative spec, argument array no shell, loud fallback',
  'index.js': 'other: host/tool lifecycle helpers, render tools gated at registration',
}

test('v392 spawn inventory: every child_process site is classified with reason', async () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const files = [...(await readdir(join(root, 'lib'))).filter(f => f.endsWith('.js')).map(f => [`lib/${f}`, f]),
    ['index.js', 'index.js']]
  for (const [rel, base] of files) {
    const src = await readFile(join(root, rel), 'utf8')
    if (!src.includes('node:child_process')) continue
    assert.ok(SPAWN_CLASSIFICATION[base]?.length > 10, `${rel} spawns subprocesses but is unclassified`)
  }
})

test('v392 detached work revalidates: revocation after handler return denies', async () => {
  const auth = issueAuthorization({ authorizationId: 'auth-detached-1', policy: 'required', projectId: 'p1', state: 'approved' })
  let detached
  await runWithExecutionContext({ projectId: 'p1', authorization: auth }, async () => {
    detached = new Promise(resolve => setTimeout(() => resolve(assertRenderSideEffect('render-executor', { audit: [] })), 5))
  })
  revokeAuthorization('auth-detached-1')
  const result = await detached
  assert.equal(result.ok, false)
  assert.equal(result.code, 'authorization-revoked')
})

test('v392 completed authorization cannot replay; supervisor denies revoked render spawn', async () => {
  const completed = issueAuthorization({ authorizationId: 'auth-done-1', policy: 'required', projectId: 'p1', state: 'completed' })
  await runWithExecutionContext({ projectId: 'p1', authorization: completed }, async () => {
    assert.equal(assertRenderSideEffect('render-executor', { audit: [] }).ok, false)
  })
  assert.equal(classifyProcessCommand('/usr/bin/ffmpeg'), 'render')
  assert.equal(classifyProcessCommand('ffprobe'), 'probe')
  const revoked = issueAuthorization({ authorizationId: 'auth-spawn-1', policy: 'required', projectId: 'p1', state: 'approved' })
  revokeAuthorization('auth-spawn-1')
  await runWithExecutionContext({ projectId: 'p1', authorization: revoked }, async () => {
    assert.throws(() => runProcess('ffmpeg', ['-version']), /authorization-revoked/)
  })
  // No context: built-in migration allowlist entry, recorded in audit ring.
  const before = sideEffectAudit.length
  assertRenderSideEffect('render-executor')
  assert.ok(sideEffectAudit.length > before)
  assert.equal(sideEffectAudit.at(-1).action, 'legacy_allowlisted_render')
})
