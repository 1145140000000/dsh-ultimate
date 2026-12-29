/**
 * dsh-svg-motion/chat-ui-presets.js
 *
 * 各大软件聊天界面 UI 预设与消息收发时间轴编译器（参考 1000010684.mp4 蒸馏扩展）。
 * 支持 Gemini / 微信 / QQ / ChatGPT / Discord / iMessage 六大主题，
 * 以及「用户发送上推 → 正在输入/思考 → 流式逐字回复 → 高亮/报错/系统切换/弹幕/表情反应」全流程时间轴编排。
 */

export const CHAT_APP_THEMES = Object.freeze({
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    platform: 'Web / Mobile App',
    mode: 'light',
    bg: '#FFFFFF',
    headerBg: '#FFFFFF',
    headerBorder: '#E5E7EB',
    userBubbleBg: '#EEF2F7',
    userBubbleText: '#1F2937',
    botBubbleBg: 'transparent',
    botBubbleText: '#111827',
    inputBg: '#F3F4F6',
    inputPlaceholder: '问问 Gemini',
    accent: '#2563EB',
    chipBg: '#EEF2FF',
    chipText: '#1D4ED8',
    errorBg: '#FEE2E2',
    errorText: '#B91C1C',
    highlightColors: ['#FEF08A', '#BBF7D0', '#FBCFE8'],
    bubbleRadius: 18,
    supportsModelBadge: true,
    defaultModelBadge: '2.5 Pro',
  },
  wechat: {
    id: 'wechat',
    name: '微信 (WeChat)',
    platform: 'Mobile App',
    mode: 'light',
    bg: '#EDEDED',
    headerBg: '#EDEDED',
    headerBorder: '#DCDCDC',
    userBubbleBg: '#95EC69',
    userBubbleText: '#111111',
    botBubbleBg: '#FFFFFF',
    botBubbleText: '#111111',
    inputBg: '#FFFFFF',
    inputPlaceholder: '发消息...',
    accent: '#07C160',
    chipBg: '#E5E5E5',
    chipText: '#666666',
    errorBg: '#FEE2E2',
    errorText: '#DC2626',
    highlightColors: ['#FEF08A', '#BAE6FD'],
    bubbleRadius: 8,
    supportsModelBadge: false,
    defaultModelBadge: null,
  },
  qq: {
    id: 'qq',
    name: 'QQ',
    platform: 'Mobile / Desktop',
    mode: 'light',
    bg: '#F2F4F8',
    headerBg: '#FFFFFF',
    headerBorder: '#E2E8F0',
    userBubbleBg: '#0099FF',
    userBubbleText: '#FFFFFF',
    botBubbleBg: '#FFFFFF',
    botBubbleText: '#1E293B',
    inputBg: '#FFFFFF',
    inputPlaceholder: '输入消息...',
    accent: '#0099FF',
    chipBg: '#E2E8F0',
    chipText: '#475569',
    errorBg: '#FEE2E2',
    errorText: '#B91C1C',
    highlightColors: ['#FEF08A', '#DDD6FE'],
    bubbleRadius: 14,
    supportsModelBadge: false,
    defaultModelBadge: null,
  },
  chatgpt: {
    id: 'chatgpt',
    name: 'ChatGPT',
    platform: 'Web / Mobile App',
    mode: 'light',
    bg: '#FFFFFF',
    headerBg: '#FFFFFF',
    headerBorder: '#E5E7EB',
    userBubbleBg: '#F4F4F4',
    userBubbleText: '#0D0D0D',
    botBubbleBg: 'transparent',
    botBubbleText: '#0D0D0D',
    inputBg: '#F4F4F4',
    inputPlaceholder: '给 ChatGPT 发送消息',
    accent: '#10A37F',
    chipBg: '#F3F4F6',
    chipText: '#374151',
    errorBg: '#FEE2E2',
    errorText: '#B91C1C',
    highlightColors: ['#FEF08A', '#A7F3D0'],
    bubbleRadius: 20,
    supportsModelBadge: true,
    defaultModelBadge: 'GPT-5',
  },
  discord: {
    id: 'discord',
    name: 'Discord',
    platform: 'Desktop / Mobile',
    mode: 'dark',
    bg: '#313338',
    headerBg: '#313338',
    headerBorder: '#1E1F22',
    userBubbleBg: '#383A40',
    userBubbleText: '#F2F3F5',
    botBubbleBg: '#2B2D31',
    botBubbleText: '#DBDEE1',
    inputBg: '#383A40',
    inputPlaceholder: '给 #general 发消息',
    accent: '#5865F2',
    chipBg: '#2B2D31',
    chipText: '#949BA4',
    errorBg: '#452226',
    errorText: '#F87171',
    highlightColors: ['#F59E0B', '#6366F1'],
    bubbleRadius: 8,
    supportsModelBadge: true,
    defaultModelBadge: 'BOT',
  },
  imessage: {
    id: 'imessage',
    name: 'iMessage',
    platform: 'iOS / macOS',
    mode: 'light',
    bg: '#FFFFFF',
    headerBg: '#F9F9FB',
    headerBorder: '#E5E5EA',
    userBubbleBg: '#007AFF',
    userBubbleText: '#FFFFFF',
    botBubbleBg: '#E9E9EB',
    botBubbleText: '#000000',
    inputBg: '#FFFFFF',
    inputPlaceholder: 'iMessage 信息',
    accent: '#007AFF',
    chipBg: '#F2F2F7',
    chipText: '#8E8E93',
    errorBg: '#FEE2E2',
    errorText: '#DC2626',
    highlightColors: ['#FEF08A', '#BFDBFE'],
    bubbleRadius: 18,
    supportsModelBadge: false,
    defaultModelBadge: null,
  },
})

export function listChatAppThemes() {
  return Object.values(CHAT_APP_THEMES).map((t) => ({
    id: t.id,
    name: t.name,
    platform: t.platform,
    mode: t.mode,
    accent: t.accent,
  }))
}

export function getChatAppTheme(themeId) {
  const key = String(themeId || 'gemini').trim().toLowerCase()
  return CHAT_APP_THEMES[key] || null
}

/**
 * 将高层次聊天事件数组编译为逐段精确时间轴（含发送动画、思考三点、流式打字、滚动偏移）。
 * 支持事件类型:
 * - user_send: { type: 'user_send', text, sender?, durationSec? }
 * - typing: { type: 'typing', label?, durationSec? }
 * - bot_stream: { type: 'bot_stream', text, sender?, cps?, highlights?: string[], errorTag?: string, durationSec? }
 * - system_chip: { type: 'system_chip', text, durationSec? }
 */
export function buildChatTimelineScript(events = [], options = {}) {
  const list = Array.isArray(events) ? events : []
  const defaultCps = Number.isFinite(options.charsPerSec) && options.charsPerSec > 0 ? options.charsPerSec : 22
  let cursor = Number.isFinite(options.startAtSec) ? options.startAtSec : 0
  const timeline = []

  for (let i = 0; i < list.length; i++) {
    const ev = list[i] || {}
    const type = ev.type || 'bot_stream'
    let dur = Number.isFinite(ev.durationSec) && ev.durationSec > 0 ? ev.durationSec : null

    if (dur === null) {
      if (type === 'user_send') dur = 0.65
      else if (type === 'typing') dur = 1.1
      else if (type === 'system_chip') dur = 0.6
      else {
        const len = String(ev.text || '').length
        dur = Math.max(0.9, Math.min(6.0, len / defaultCps + 0.35))
      }
    }

    const startSec = Number(cursor.toFixed(3))
    const endSec = Number((cursor + dur).toFixed(3))
    timeline.push({
      index: i,
      type,
      text: String(ev.text || ''),
      sender: ev.sender || (type === 'user_send' ? 'User' : 'Assistant'),
      label: ev.label || (type === 'typing' ? '正在输入...' : null),
      highlights: Array.isArray(ev.highlights) ? ev.highlights : [],
      errorTag: ev.errorTag || null,
      startSec,
      endSec,
      durationSec: Number(dur.toFixed(3)),
    })
    cursor = endSec
  }

  return {
    totalDurationSec: Number(cursor.toFixed(3)),
    eventCount: timeline.length,
    events: timeline,
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * 生成自包含的拟真聊天界面 HTML（内置 window.renderFrame(t) 逐帧驱动入口，可直接给 sequence_compose externalHtml 或浏览器录制）。
 */
export function renderChatUiHtml({
  themeId = 'gemini',
  title = 'AI 聊天剧场演示',
  contactName = 'Gemini',
  modelBadge = null,
  events = [],
  width = 1080,
  height = 1920,
} = {}) {
  const theme = getChatAppTheme(themeId) || CHAT_APP_THEMES.gemini
  const compiled = buildChatTimelineScript(events)
  const badgeText = modelBadge || theme.defaultModelBadge
  const payloadJson = JSON.stringify({ theme, contactName, badgeText, compiled })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${width}px; height: ${height}px; overflow: hidden;
    background: #0b0d12; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
  }
  .stage-title {
    color: #fff; font-size: ${Math.round(width * 0.044)}px; font-weight: 800;
    text-align: center; margin-bottom: ${Math.round(height * 0.02)}px; line-height: 1.3;
  }
  .phone-card {
    width: ${Math.round(width * 0.86)}px; height: ${Math.round(height * 0.78)}px;
    background: ${theme.bg}; border-radius: 28px; overflow: hidden;
    display: flex; flex-direction: column; box-shadow: 0 24px 64px rgba(0,0,0,0.45);
    border: 1px solid ${theme.headerBorder};
  }
  .chat-header {
    height: 76px; padding: 0 22px; background: ${theme.headerBg};
    border-bottom: 1px solid ${theme.headerBorder};
    display: flex; align-items: center; justify-content: space-between;
    color: ${theme.botBubbleText}; font-weight: 700; font-size: 24px;
  }
  .badge {
    font-size: 15px; padding: 4px 12px; border-radius: 999px;
    background: ${theme.chipBg}; color: ${theme.chipText}; font-weight: 600;
  }
  .chat-body {
    flex: 1; padding: 22px; overflow: hidden; display: flex; flex-direction: column; gap: 16px;
  }
  .msg-row { display: flex; width: 100%; }
  .msg-row.user { justify-content: flex-end; }
  .msg-row.bot { justify-content: flex-start; }
  .msg-row.sys { justify-content: center; }
  .bubble {
    max-width: 82%; padding: 14px 18px; border-radius: ${theme.bubbleRadius}px;
    font-size: 22px; line-height: 1.5; word-break: break-word;
  }
  .bubble.user { background: ${theme.userBubbleBg}; color: ${theme.userBubbleText}; }
  .bubble.bot { background: ${theme.botBubbleBg}; color: ${theme.botBubbleText}; }
  .sys-chip {
    background: ${theme.chipBg}; color: ${theme.chipText};
    font-size: 16px; padding: 6px 14px; border-radius: 999px;
  }
  .err-tag {
    display: inline-block; margin-top: 6px; padding: 4px 10px; border-radius: 8px;
    background: ${theme.errorBg}; color: ${theme.errorText}; font-family: monospace; font-size: 18px;
  }
  .hl { background: ${theme.highlightColors[0]}; color: #111; padding: 0 4px; border-radius: 4px; }
  .chat-input {
    height: 74px; margin: 0 18px 18px; padding: 0 22px; border-radius: 999px;
    background: ${theme.inputBg}; border: 1px solid ${theme.headerBorder};
    display: flex; align-items: center; justify-content: space-between;
    color: #9CA3AF; font-size: 20px;
  }
  .send-dot { width: 34px; height: 34px; border-radius: 50%; background: ${theme.accent}; }
</style>
</head>
<body>
  <div class="stage-title">${escapeHtml(title)}</div>
  <div class="phone-card">
    <div class="chat-header">
      <span>${escapeHtml(contactName)}</span>
      ${badgeText ? `<span class="badge">${escapeHtml(badgeText)}</span>` : '<span></span>'}
    </div>
    <div class="chat-body" id="chatBody"></div>
    <div class="chat-input">
      <span id="inputText">${escapeHtml(theme.inputPlaceholder)}</span>
      <span class="send-dot"></span>
    </div>
  </div>
<script>
  const DATA = ${payloadJson};
  function esc(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }
  function applyHighlights(html, words) {
    let out = html;
    for (const w of (words || [])) {
      if (!w) continue;
      out = out.split(esc(w)).join('<span class="hl">' + esc(w) + '</span>');
    }
    return out;
  }
  window.renderFrame = function(t) {
    const body = document.getElementById('chatBody');
    const inputEl = document.getElementById('inputText');
    let html = '';
    let activeInput = DATA.theme.inputPlaceholder;
    for (const ev of DATA.compiled.events) {
      if (t < ev.startSec) continue;
      const p = Math.min(1, Math.max(0, (t - ev.startSec) / Math.max(0.01, ev.durationSec)));
      if (ev.type === 'user_send') {
        if (p < 0.35) {
          const chars = Math.max(1, Math.floor(ev.text.length * (p / 0.35)));
          activeInput = ev.text.slice(0, chars);
        } else {
          html += '<div class="msg-row user"><div class="bubble user">' + esc(ev.text) + '</div></div>';
        }
      } else if (ev.type === 'typing') {
        if (t <= ev.endSec) {
          const dots = '.'.repeat(1 + (Math.floor(t * 4) % 3));
          html += '<div class="msg-row bot"><div class="bubble bot">' + esc(ev.label || '正在输入') + dots + '</div></div>';
        }
      } else if (ev.type === 'system_chip') {
        html += '<div class="msg-row sys"><span class="sys-chip">' + esc(ev.text) + '</span></div>';
      } else {
        const chars = Math.floor(ev.text.length * Math.min(1, p * 1.15));
        const shown = applyHighlights(esc(ev.text.slice(0, chars)), ev.highlights);
        const err = (ev.errorTag && p > 0.35) ? '<div><span class="err-tag">' + esc(ev.errorTag) + '</span></div>' : '';
        html += '<div class="msg-row bot"><div class="bubble bot">' + shown + err + '</div></div>';
      }
    }
    body.innerHTML = html;
    inputEl.textContent = activeInput;
  };
  window.renderFrame(DATA.compiled.totalDurationSec);
</script>
</body>
</html>`
}

/**
 * Round 3 — Dark-mode AI thinking UI preset tokens.
 * Features collapsible step accordions, elapsed timer badges (e.g. `思考了 1m 45s`),
 * subtle active-row shimmer, and zero noisy particle spam.
 */
export const DARK_THINKING_UI_PRESETS = Object.freeze({
  default: Object.freeze({
    id: 'dark-thinking-default',
    bg: '#0D1016',
    surface: '#151A23',
    border: 'rgba(255, 255, 255, 0.08)',
    text: '#E8ECF2',
    muted: '#8B95A5',
    accent: '#6EA8FF',
    accordion: Object.freeze({
      collapsible: true,
      defaultExpanded: false,
      chevronTransitionMs: 180,
      rowPaddingPx: 12,
    }),
    timerBadge: Object.freeze({
      fontFamily: 'JetBrains Mono, monospace',
      format: '思考了 {m}m {s}s',
      bg: 'rgba(255, 255, 255, 0.05)',
      borderRadiusPx: 999,
    }),
    shimmer: Object.freeze({
      enabled: true,
      mode: 'subtle-active-row',
      opacityPeak: 0.14,
      periodMs: 1800,
    }),
    particles: false,
  }),
})

export function formatThinkingElapsed(seconds = 0, { locale = 'zh' } = {}) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const m = Math.floor(total / 60)
  const s = total % 60
  if (locale === 'en') return m > 0 ? `Thought for ${m}m ${s}s` : `Thought for ${s}s`
  return m > 0 ? `思考了 ${m}m ${s}s` : `思考了 ${s}s`
}

export function buildDarkThinkingAccordionState({
  steps = [],
  elapsedSec = 105,
  activeStepIndex = -1,
  expanded = false,
  locale = 'zh',
} = {}) {
  const token = DARK_THINKING_UI_PRESETS.default
  return {
    theme: token.id,
    expanded: Boolean(expanded),
    particles: false,
    timerBadge: formatThinkingElapsed(elapsedSec, { locale }),
    tokens: token,
    steps: (Array.isArray(steps) ? steps : []).map((step, i) => ({
      index: i,
      label: typeof step === 'string' ? step : String(step?.label || `Step ${i + 1}`),
      active: i === activeStepIndex,
      shimmer: i === activeStepIndex && token.shimmer.enabled,
      done: activeStepIndex >= 0 ? i < activeStepIndex : true,
    })),
  }
}
