import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGeminiCliArgs, listExternalRuntimes, runGeminiCliHeadless } from '../lib/external-runtime.js'
import { buildAestheticSearchGuide, CROSS_END_AI_POLICY, REFERENCE_DESIGN_SOURCES } from '../lib/aesthetic-search-guide.js'

test('external-runtime registers gemini-cli and builds safe headless args', () => {
  const rows = listExternalRuntimes()
  assert.ok(rows.some(x => x.id === 'gemini-cli' && x.command === 'gemini'))

  const empty = buildGeminiCliArgs({ prompt: '   ' })
  assert.equal(empty.ok, false)

  const badFmt = buildGeminiCliArgs({ prompt: 'hi', outputFormat: 'xml' })
  assert.equal(badFmt.ok, false)

  const badModel = buildGeminiCliArgs({ prompt: 'hi', model: 'gemini;rm -rf /' })
  assert.equal(badModel.ok, false)

  const ok = buildGeminiCliArgs({
    prompt: 'Analyze storyboard',
    outputFormat: 'stream-json',
    model: 'gemini-2.5-flash',
    includeDirs: ['../lib', '../docs'],
  })
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.args, [
    '-p', 'Analyze storyboard',
    '--output-format', 'stream-json',
    '-m', 'gemini-2.5-flash',
    '--include-directories', '../lib,../docs',
  ])
})

test('runGeminiCliHeadless degrades cleanly and parses JSON output', async () => {
  const missing = await runGeminiCliHeadless({
    prompt: 'test',
    runner: async () => ({ status: null, error: { code: 'ENOENT', message: 'not found' } }),
  })
  assert.equal(missing.ok, false)
  assert.equal(missing.status, 'missing-gemini-cli')

  const rejected = await runGeminiCliHeadless({
    prompt: 'test',
    command: '/usr/bin/gemini',
    runner: async () => ({ status: 0, stdout: '{}' }),
  })
  assert.equal(rejected.ok, false)
  assert.equal(rejected.status, 'rejected')

  const parsed = await runGeminiCliHeadless({
    prompt: 'return summary',
    outputFormat: 'json',
    runner: async (_cmd, _args, opts) => {
      assert.equal(opts.shell, false)
      return { status: 0, stdout: JSON.stringify({ response: 'ok', summary: 'ready' }) }
    },
  })
  assert.equal(parsed.ok, true)
  assert.equal(parsed.data.summary, 'ready')
})

test('aesthetic-search-guide lists new reference repos and gemini-cli policy', () => {
  const guide = buildAestheticSearchGuide({ comprehensive: true })
  assert.equal(CROSS_END_AI_POLICY.headlessCliChannels['gemini-cli'].replacesWebBridge, false)
  assert.equal(guide.crossEndAiPolicy.headlessCliChannels['gemini-cli'].defaultFormat, 'json')
  for (const domain of [
    'github.com/vargHQ/awesome-ai-video-agents',
    'github.com/remotion-dev/skills',
    'github.com/kajisho5/ffmpeg-skill',
    'github.com/google-gemini/gemini-cli',
  ]) {
    assert.ok(REFERENCE_DESIGN_SOURCES.some(item => item.domain === domain), domain)
  }
})
