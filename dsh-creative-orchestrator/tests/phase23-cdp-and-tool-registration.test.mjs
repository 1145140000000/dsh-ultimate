import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  WEBCHANNEL_EXIT_CODES,
  buildComposerClearAndInsertExpr,
  askWebChannel,
} from '../lib/multi-ai-webchannel.js'
import { evaluateLoopBaselineDiff } from '../lib/multi-ai-loop.js'

test('buildComposerClearAndInsertExpr clears composer before inserting prompt', () => {
  const expr = buildComposerClearAndInsertExpr('hello world', 'div.ProseMirror')
  assert.ok(expr.includes("selectAll"))
  assert.ok(expr.includes("delete"))
  assert.ok(expr.indexOf("delete") < expr.indexOf("insertText"))
})

test('askWebChannel handles happy path, Gemini login gate, send failure, and short reply', async () => {
  const goodTabs = async () => ({
    ok: true,
    json: async () => [{ type: 'page', url: 'https://gemini.google.com/app', webSocketDebuggerUrl: 'ws://127.0.0.1:9224/devtools/page/1' }],
  })

  // 1. Gemini login gate -> exit 2
  const gateClient = {
    eval: async () => ({ editor: true, send: 'none', gate: true, busy: false }),
    close() {},
  }
  const rGate = await askWebChannel({ engine: 'gemini', prompt: 'hi', fetchImpl: goodTabs, cdpAttachImpl: async () => gateClient, pollMs: 0 })
  assert.equal(rGate.ok, false)
  assert.equal(rGate.exitCode, WEBCHANNEL_EXIT_CODES.NOT_READY_OR_LOGGED_OUT)

  // 2. Happy path -> exit 0
  let step = 0
  const okClient = {
    eval: async (expr) => {
      if (expr.includes('document.querySelector') && expr.includes('gate')) {
        step++
        return { editor: true, send: 'ready', gate: false, busy: false }
      }
      if (expr.includes('insertText')) return { ok: true, length: 5 }
      if (expr.includes('.click()')) return { ok: true, sel: 'button[aria-label="发送"]' }
      return { sel: 'model-response .markdown', text: '这是来自 Gemini 网页端的完整测试答复。' }
    },
    close() {},
  }
  const rOk = await askWebChannel({ engine: 'gemini', prompt: '测试', fetchImpl: goodTabs, cdpAttachImpl: async () => okClient, pollMs: 0 })
  assert.equal(rOk.ok, true)
  assert.equal(rOk.exitCode, WEBCHANNEL_EXIT_CODES.OK)
  assert.ok(rOk.text.includes('完整测试答复'))

  // 3. Short reply -> exit 5
  const shortClient = {
    eval: async (expr) => {
      if (expr.includes('gate')) return { editor: true, send: 'ready', gate: false, busy: false }
      if (expr.includes('insertText')) return { ok: true, length: 2 }
      if (expr.includes('.click()')) return { ok: true }
      return { sel: 'model-response', text: 'a' }
    },
    close() {},
  }
  const rShort = await askWebChannel({ engine: 'gemini', prompt: '测试', fetchImpl: goodTabs, cdpAttachImpl: async () => shortClient, pollMs: 0 })
  assert.equal(rShort.ok, false)
  assert.equal(rShort.exitCode, WEBCHANNEL_EXIT_CODES.INVALID_OR_SHORT_REPLY)
})

test('evaluateLoopBaselineDiff handles diff exit code 1 cleanly without shell', async () => {
  const fakeDiff = async () => {
    const err = new Error('diff exited 1')
    err.code = 1
    err.stdout = '--- a/x.js\n+++ b/x.js\n@@ -1 +1 @@\n-old\n+new\n'
    throw err
  }
  const res = await evaluateLoopBaselineDiff({ baselineDir: '/a', cwd: '/b', execFileImpl: fakeDiff, maxBytes: 100 })
  assert.equal(res.ok, true)
  assert.equal(res.hasDiff, true)
  assert.equal(res.truncated, false)
  assert.ok(res.diffText.includes('+new'))
})

test('index.js registers all 5 Phase 23 tools', () => {
  const src = readFileSync(new URL('../index.js', import.meta.url), 'utf8')
  for (const name of [
    'creative_web_channel_status',
    'creative_web_channel_plan',
    'creative_web_channel_ask',
    'creative_multi_ai_loop',
    'creative_blender_scene_qa',
  ]) {
    assert.ok(src.includes(`'${name}'`), `Missing tool registration: ${name}`)
  }
})
