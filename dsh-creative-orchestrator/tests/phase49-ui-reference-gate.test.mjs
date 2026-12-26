import test from 'node:test'
import assert from 'node:assert/strict'

import {
  STUDIO_RULE_TOGGLES,
  RULE_PRESETS,
  buildDynamicDirectorPrompt,
} from '../lib/rules-and-prompts.js'
import {
  UI_GATE_ERRORS,
  detectUiBrandTargets,
  verifyUiReferenceManifest,
  buildUiSearchChecklist,
} from '../lib/ui-reference-gate.js'
import { createDegradationLedger } from '../lib/phase44-anti-slop.js'

test('phase49: rules-and-prompts promotes UI & reference search to hard rule', () => {
  assert.equal(STUDIO_RULE_TOGGLES.uiRealReferenceGate.kind, 'hard')
  assert.equal(STUDIO_RULE_TOGGLES.uiRealReferenceGate.enabled, true)
  assert.equal(STUDIO_RULE_TOGGLES.comprehensiveWebSearch.kind, 'hard')
  assert.equal(RULE_PRESETS.minimal.values.uiRealReferenceGate, false)
  assert.equal(RULE_PRESETS.recommended.values.uiRealReferenceGate, true)

  const onPrompt = buildDynamicDirectorPrompt({ toggles: structuredClone(STUDIO_RULE_TOGGLES) })
  assert.match(onPrompt, /强制联网核验与真实 UI 门控（硬规则）/)
  assert.match(onPrompt, /严禁“以为自己知道”/)
  assert.match(onPrompt, /verifyUiReferenceManifest/)
  assert.equal(onPrompt.includes('聊天/软件界面模板'), false)

  const offToggles = structuredClone(STUDIO_RULE_TOGGLES)
  offToggles.uiRealReferenceGate.enabled = false
  const offPrompt = buildDynamicDirectorPrompt({ toggles: offToggles })
  assert.equal(offPrompt.includes('强制联网核验与真实 UI 门控'), false)
  // Falls back to soft autoSearch suggestion when hard gate is turned off
  assert.match(offPrompt, /自动搜索/)
})

test('phase49: ui-reference-gate detects multi-brand UI prompt targets', () => {
  const prompt = '开头用浏览器搜索，场景变为 ChatGPT、Gemini、DeepSeek、Qwen 网页端，最后转为 Google 搜索页。'
  const targets = detectUiBrandTargets(prompt)
  const ids = targets.map(t => t.id)
  assert.deepEqual(ids, ['chatgpt', 'gemini', 'deepseek', 'qwen', 'google-search'])

  const checklist = buildUiSearchChecklist(prompt)
  assert.match(checklist, /UI 真实性强制检索清单/)
  assert.match(checklist, /通义千问 Qwen/)
})

test('phase49: ui-reference-gate blocks missing, unsourced, handdrawn, and cloned templates', () => {
  const prompt = '场景切换 ChatGPT、Gemini、DeepSeek、Qwen 网页端。'

  // 1. All missing
  const emptyRes = verifyUiReferenceManifest({ promptText: prompt, references: [] })
  assert.equal(emptyRes.ok, false)
  assert.equal(emptyRes.issues.length, 4)
  assert.ok(emptyRes.issues.every(i => i.code === UI_GATE_ERRORS.MISSING_REFERENCE))

  // 2. Cloned template fingerprint + missing sourceUrl + handdrawn fallback
  const badRes = verifyUiReferenceManifest({
    promptText: prompt,
    references: [
      { brand: 'chatgpt', sourceUrl: '', assetPath: '/tmp/a.png', sha256: 'hash-1' },
      { brand: 'gemini', sourceUrl: 'https://example.com/g.png', assetPath: '/tmp/same.png', sha256: 'same-hash' },
      { brand: 'deepseek', sourceUrl: 'https://example.com/d.png', assetPath: '/tmp/same.png', sha256: 'same-hash' },
      { brand: 'qwen', sourceUrl: 'https://example.com/q.png', handdrawn: true },
    ],
  })
  assert.equal(badRes.ok, false)
  const codes = badRes.issues.map(i => i.code)
  assert.ok(codes.includes(UI_GATE_ERRORS.SOURCE_URL_REQUIRED))
  assert.ok(codes.includes(UI_GATE_ERRORS.TEMPLATE_CLONE_DETECTED))
  assert.ok(codes.includes(UI_GATE_ERRORS.HANDDRAWN_FALLBACK_BLOCKED))

  // 3. Valid distinct sourced references pass
  const okRes = verifyUiReferenceManifest({
    promptText: prompt,
    references: [
      { brand: 'chatgpt', sourceUrl: 'https://openai.com/chatgpt', assetPath: '/tmp/chatgpt.png', sha256: 'h1' },
      { brand: 'gemini', sourceUrl: 'https://gemini.google.com', assetPath: '/tmp/gemini.png', sha256: 'h2' },
      { brand: 'deepseek', sourceUrl: 'https://chat.deepseek.com', assetPath: '/tmp/deepseek.png', sha256: 'h3' },
      { brand: 'qwen', sourceUrl: 'https://tongyi.aliyun.com', assetPath: '/tmp/qwen.png', sha256: 'h4' },
    ],
  })
  assert.equal(okRes.ok, true)
  assert.equal(okRes.verified.length, 4)
  assert.equal(okRes.issues.length, 0)
})

test('phase49: phase44-anti-slop createDegradationLedger no longer throws ReferenceError', () => {
  const ledger = createDegradationLedger({
    environment: [{ effect: 'volumetric-light', reason: 'software-gl' }],
  })
  assert.equal(ledger.schemaVersion, 2)
  assert.equal(ledger.provenance, 'unattested')
  assert.equal(ledger.hasDegradation, true)
  assert.equal(ledger.entries.length, 1)
})
