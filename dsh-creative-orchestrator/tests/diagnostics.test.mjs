import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { diagnoseEnvironment } from '../lib/diagnostics.js'

test('environment diagnostic reports observable dependencies without credentials', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-diagnose-'))
  try {
    const result = await diagnoseEnvironment({ mediaRoots: [root], ffmpegPath: 'definitely-not-a-real-binary', ffprobePath: 'definitely-not-a-real-binary' }, { llm: { async *stream() {} } })
    assert.equal(result.checks.find(x => x.id === 'host-llm-stream').ok, true)
    assert.equal(result.checks.find(x => x.id === 'media-roots').ok, true)
    assert.equal(result.binaries.ffmpeg.available, false)
    assert.match(result.credentialPolicy, /never reads or exports/)
  } finally { await rm(root, { recursive: true, force: true }) }
})


test('diagnostic distinguishes route configuration from live connectivity and never exposes credential values', async () => {
  const result = await diagnoseEnvironment({
    routing: { roles: { director: { provider: 'host-provider', model: 'director-model', apiKey: 'DO_NOT_EXPOSE' }, reviewer: { provider: 'review-provider' } }, },
    rendererAdapter: { id: 'chromium-local' },
  }, { llm: { async *stream() {} } })
  assert.equal(result.roleRouting.find(x => x.role === 'director').status, 'configured-not-probed')
  assert.equal(result.roleRouting.find(x => x.role === 'reviewer').status, 'not-configured')
  assert.equal(result.routingSummary.liveConnectivityTested, false)
  assert.equal(result.rendererAdapter.status, 'missing-executable-path')
  const serialized = JSON.stringify(result)
  assert.equal(serialized.includes('DO_NOT_EXPOSE'), false)
  assert.match(result.statusSemantics.verified, /successful operation/)
})
