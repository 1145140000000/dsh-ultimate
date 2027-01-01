import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CHAT_APP_THEMES,
  listChatAppThemes,
  getChatAppTheme,
  buildChatTimelineScript,
  renderChatUiHtml,
} from '../chat-ui-presets.js'
import { apply } from '../index.js'

test('CHAT_APP_THEMES provides 6 complete chat app UI themes', () => {
  const list = listChatAppThemes()
  assert.equal(list.length, 6)
  assert.deepEqual(
    list.map((t) => t.id),
    ['gemini', 'wechat', 'qq', 'chatgpt', 'discord', 'imessage'],
  )
  for (const id of Object.keys(CHAT_APP_THEMES)) {
    const t = getChatAppTheme(id)
    assert.ok(t.bg && t.userBubbleBg && t.inputBg && t.accent)
  }
})

test('buildChatTimelineScript compiles sequential timestamps for send, typing, stream, and system_chip', () => {
  const out = buildChatTimelineScript([
    { type: 'user_send', text: '帮我修个小 Bug' },
    { type: 'typing', label: '正在深度自省' },
    { type: 'bot_stream', text: '包在我身上！', highlights: ['包在我身上'], errorTag: 'Error: still failing' },
    { type: 'system_chip', text: '已切换模型' },
  ])
  assert.equal(out.eventCount, 4)
  assert.ok(out.totalDurationSec > 2.5)
  for (let i = 1; i < out.events.length; i++) {
    assert.equal(out.events[i].startSec, out.events[i - 1].endSec)
  }
  assert.equal(out.events[2].errorTag, 'Error: still failing')
})

test('renderChatUiHtml outputs self-contained HTML with window.renderFrame(t) for any theme', () => {
  const html = renderChatUiHtml({
    themeId: 'wechat',
    title: '微信聊天模拟测试',
    contactName: '产品经理',
    events: [
      { type: 'user_send', text: '这个需求今天能上吗？' },
      { type: 'typing', label: '对方正在输入' },
      { type: 'bot_stream', text: '没问题，马上安排！', highlights: ['马上安排'] },
    ],
  })
  assert.match(html, /window\.renderFrame\s*=\s*function\(t\)/)
  assert.match(html, /#95EC69/)
  assert.match(html, /产品经理/)
})

test('svg_motion_chat_ui tool is registered in plugin and handles list_themes and render_html', async () => {
  const tools = new Map()
  const fakeCtx = {
    tools: {
      register(tool) {
        tools.set(tool.name, tool)
        return () => tools.delete(tool.name)
      },
    },
    systemPrompt: {
      section() {
        return () => {}
      },
    },
  }
  apply(fakeCtx, {})
  const chatTool = tools.get('svg_motion_chat_ui')
  assert.ok(chatTool, 'svg_motion_chat_ui should be registered')

  const themesRes = await chatTool.execute({ action: 'list_themes' })
  assert.equal(themesRes.count, 6)

  const htmlRes = await chatTool.execute({
    action: 'render_html',
    themeId: 'discord',
    contactName: '#general',
    events: [{ type: 'user_send', text: 'Hello Discord!' }],
  })
  assert.equal(htmlRes.themeId, 'discord')
  assert.match(htmlRes.html, /#313338/)
})
