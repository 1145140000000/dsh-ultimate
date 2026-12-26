import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  WEBCHANNEL_EXIT_CODES,
  resolveWebChannelConfig,
  detectGeminiLoginGate,
  evaluateWebChannelImageGuard,
  probeWebChannelStatus,
  buildWebChannelPipelinePlan,
} from '../lib/multi-ai-webchannel.js'
import {
  detectQuotaStop,
  validateLoopPaths,
  resolveResumeReviewPath,
  buildAdapterCommandArgs,
  createLoopRoundPlan,
} from '../lib/multi-ai-loop.js'
import { CROSS_END_AI_POLICY } from '../lib/aesthetic-search-guide.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

test('webchannel config supports env port overrides and verifies /json/list target host', async () => {
  const cfg = resolveWebChannelConfig({ env: { DSH_WEBCHAN_GPT_PORT: '9335' } })
  assert.equal(cfg.channels.gpt.port, 9335)
  assert.equal(cfg.channels.gemini.port, 9224)

  // Simulate another app's CDP (e.g. Antigravity IDE) returning non-matching tab URL
  const fakeWrongHost = async () => ({
    ok: true,
    json: async () => [{ type: 'page', url: 'http://127.0.0.1:9222/workbench' }],
  })
  const wrong = await probeWebChannelStatus({ engine: 'gpt', config: cfg, fetchImpl: fakeWrongHost })
  assert.equal(wrong.ok, false)
  assert.equal(wrong.cdp, true)
  assert.equal(wrong.targetMatched, false)
  assert.equal(wrong.exitCode, WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT)

  const fakeGood = async () => ({
    ok: true,
    json: async () => [{ type: 'page', url: 'https://chatgpt.com/c/123' }],
  })
  const good = await probeWebChannelStatus({ engine: 'gpt', config: cfg, fetchImpl: fakeGood })
  assert.equal(good.ok, true)
  assert.equal(good.targetMatched, true)
})

test('Gemini login gate, GPT image quota guard, and pipeline plan behave safely', () => {
  assert.equal(detectGeminiLoginGate('请先 登录即可关联到 Google 应用 再继续'), true)
  assert.equal(detectGeminiLoginGate('这是正常的回答正文'), false)

  assert.equal(evaluateWebChannelImageGuard({ engine: 'gpt', dailyUsed: 2, dailyQuota: 2 }).allowed, false)
  assert.equal(evaluateWebChannelImageGuard({ engine: 'gpt', previousFailed: true }).allowed, false)
  assert.equal(evaluateWebChannelImageGuard({ engine: 'gpt', dailyUsed: 1, dailyQuota: 2 }).allowed, true)

  const pipe = buildWebChannelPipelinePlan({ engines: ['gpt', 'gemini'], maxRounds: 3, roundDir: 'rounds' })
  assert.equal(pipe.steps.length, 3)
  assert.equal(pipe.steps[0].outputFile, 'rounds/01-gpt.md')
  assert.equal(pipe.steps[1].outputFile, 'rounds/02-gemini.md')
  assert.equal(pipe.steps[2].outputFile, 'rounds/03-gpt.md')
})

test('multi-ai-loop enforces quota exit+regex, read-only reviewer, path whitelist, and resume fallback', () => {
  assert.equal(detectQuotaStop({ exitCode: 0, logText: '429 Too Many' }).stop, false)
  assert.equal(detectQuotaStop({ exitCode: 1, logText: 'Individual quota reached' }).stop, true)

  const rev = buildAdapterCommandArgs({ adapter: 'codex', role: 'reviewer', outputFile: 'out.md', cwd: '/tmp/repo' })
  assert.equal(rev.readOnly, true)
  assert.equal(rev.shell, false)
  assert.ok(rev.args.includes('read-only'))
  assert.ok(!rev.args.includes('workspace-write'))

  const root = mkdtempSync(join(tmpdir(), 'dsh-p17-'))
  try {
    assert.equal(validateLoopPaths({ cwd: '/etc', roundDir: root, allowedRoots: [root] }).ok, false)
    assert.equal(validateLoopPaths({ cwd: root, roundDir: join(root, 'rounds'), allowedRoots: [root] }).ok, true)

    mkdirSync(join(root, 'rounds', 'round-101'), { recursive: true })
    mkdirSync(join(root, 'rounds', 'round-109'), { recursive: true })
    writeFileSync(join(root, 'rounds', 'round-101', '2-codex-review.md'), 'r101')
    writeFileSync(join(root, 'rounds', 'round-109', '2-codex-review.md'), 'r109')
    // Target round 113 missing round-112 -> should fall back to round-109
    const resumed = resolveResumeReviewPath(join(root, 'rounds'), 113)
    assert.ok(resumed && resumed.endsWith('round-109/2-codex-review.md'))

    const plan = createLoopRoundPlan({ cwd: root, roundDir: join(root, 'rounds'), allowedRoots: [root], startRound: 1, maxRounds: 2, dryRun: true })
    assert.equal(plan.ok, true)
    assert.equal(plan.rounds.length, 2)
    assert.equal(plan.rounds[0].review.command.readOnly, true)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('CROSS_END_AI_POLICY marks webchannel integrated and Web UI serves /api/studio/webchannel', async () => {
  assert.equal(CROSS_END_AI_POLICY.status, 'integrated-webchannel-and-loop')
  const dataRoot = mkdtempSync(join(tmpdir(), 'dsh-p17-ui-'))
  const srv = await startCreativeWebUiServer({ dataRoot, port: 0, createDashboardBridge: () => ({}) })
  try {
    const res = await fetch(`${srv.url}api/studio/webchannel`)
    assert.equal(res.status, 200)
    const data = await res.json()
    assert.equal(data.ok, true)
    assert.equal(data.policyStatus, 'integrated-webchannel-and-loop')
    assert.ok(data.pipeline.steps.length >= 2)
    assert.ok(data.loopPreview.rounds.length >= 1)
  } finally {
    await srv.close()
    rmSync(dataRoot, { recursive: true, force: true })
  }
})
