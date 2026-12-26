import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  STUDIO_RULE_TOGGLES,
  SUBAGENT_REVIEW_PROMPT_TEMPLATE,
  buildDynamicDirectorPrompt,
} from '../lib/rules-and-prompts.js'
import {
  updateStudioConfig,
  ensureOutputSubfolders,
  listMappedOutputFiles,
  recordToolLog,
  getToolLogs,
  buildCliMappingSnapshot,
} from '../lib/studio-config-store.js'

test('v31 dynamic prompt omits disabled multiAiChannel and hardRulesEnabled', () => {
  const toggles = structuredClone(STUDIO_RULE_TOGGLES)
  toggles.multiAiChannel.enabled = false
  toggles.hardRulesEnabled.enabled = false
  toggles.autoArtText.enabled = true
  toggles.multiFont.enabled = true

  const prompt = buildDynamicDirectorPrompt({ toggles, pluginSummary: '- test' })
  assert.equal(prompt.includes('多 AI 协同通道'), false)
  assert.equal(prompt.includes('增强硬规则'), false)
  assert.match(prompt, /个性化引导建议（非硬性约束）/)
  assert.match(prompt, /自动艺术字/)
  assert.match(prompt, /多字体搭配/)
  assert.match(prompt, /音频静止\/留白段/)
  assert.match(prompt, /最多复审 1 次/)
})

test('v31 subagent review prompt enforces objective single-pass non-plugin-constrained review', () => {
  assert.match(SUBAGENT_REVIEW_PROMPT_TEMPLATE, /不参照插件的硬约束规则/)
  assert.match(SUBAGENT_REVIEW_PROMPT_TEMPLATE, /不无中生有硬找茬/)
  assert.match(SUBAGENT_REVIEW_PROMPT_TEMPLATE, /优先级高于插件约束/)
  assert.match(SUBAGENT_REVIEW_PROMPT_TEMPLATE, /只复审这一次/)
})

test('v31 studio-config-store manages output subfolders, Colab validation, logs, and CLI map', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v31-'))
  try {
    const outDir = join(tmp, 'renders-root')
    const cfg = updateStudioConfig({
      outputDir: outDir,
      colab: { enabled: true, endpoint: 'https://example.com/colab', preferLocalAe: true },
    }, tmp)
    assert.equal(cfg.outputDir, outDir)
    assert.equal(cfg.colab.enabled, true)

    assert.throws(() => updateStudioConfig({ colab: { endpoint: 'ftp://bad' } }, tmp))

    ensureOutputSubfolders(outDir)
    const mapped = listMappedOutputFiles({ rootDir: outDir })
    assert.equal(mapped.exists, true)
    assert.equal(mapped.subfolders.length, 5)
    assert.ok(mapped.subfolders.every(s => s.exists))

    recordToolLog({ tool: 'atomstudy_moodreel_distill', status: 'ok', summary: 'beat+silence analyzed' })
    const logs = getToolLogs({ limit: 5 })
    assert.ok(logs.some(l => l.tool === 'atomstudy_moodreel_distill'))

    const cli = buildCliMappingSnapshot()
    assert.ok(cli.commands.length >= 5)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v35 director-decision-guide exists and toggle emits 1 line on / 0 lines off', () => {
  const guidePath = join(process.cwd(), 'dsh-creative-orchestrator', 'references', 'director-decision-guide.md')
  const altPath = join(process.cwd(), 'references', 'director-decision-guide.md')
  assert.ok(existsSync(guidePath) || existsSync(altPath), 'director-decision-guide.md must exist')

  const onToggles = structuredClone(STUDIO_RULE_TOGGLES)
  onToggles.directorDecisionGuide.enabled = true
  assert.match(buildDynamicDirectorPrompt({ toggles: onToggles }), /director-decision-guide\.md/)

  const offToggles = structuredClone(STUDIO_RULE_TOGGLES)
  offToggles.directorDecisionGuide.enabled = false
  assert.equal(buildDynamicDirectorPrompt({ toggles: offToggles }).includes('director-decision-guide.md'), false)
})
