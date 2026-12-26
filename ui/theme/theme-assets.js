/**
 * Original layered SVG mascot inspired by Nachoneko's motif
 * (silver-grey hair, blue eyes, cat ears, blue-white ribbon).
 * Separate eye & accessory layers allow clean blink and state transitions
 * without distorting the character silhouette or scraping external copyrighted art.
 */

export const ASSET_PROVENANCE = Object.freeze({
  id: 'nachoneko-studio-mascot-svg',
  source: 'original-inline-svg-layered-asset',
  license: 'project-authored-original',
  states: ['idle', 'working', 'rendering', 'success', 'error', 'sleepy'],
})

export const ASSISTANT_STATES = Object.freeze({
  idle: { label: '日常待机', hint: '工作台已就绪，等待下一步创作指令。', badge: 'IDLE' },
  working: { label: '任务执行中', hint: '正在处理分镜、音频或编码任务…', badge: 'WORK' },
  rendering: { label: '视频渲染中', hint: '正在逐帧合成画面，请留意分段进度。', badge: 'RENDER' },
  success: { label: '任务完成', hint: '产出已就绪，可以预览或核验结果。', badge: 'DONE' },
  error: { label: '需要注意', hint: '检测到失败任务，可在任务中心查看日志并恢复。', badge: 'ALERT' },
  sleepy: { label: '夜间休息', hint: '长时间无操作，已切换为低刺激柔和状态。', badge: 'SLEEP' },
})

export function renderNachonekoSvg(state = 'idle') {
  const s = ASSISTANT_STATES[state] ? state : 'idle'
  const eyeMarkup = s === 'sleepy'
    ? `<path d="M39 54 Q43 58 47 54" stroke="#366294" stroke-width="2.2" stroke-linecap="round" fill="none"/>
       <path d="M57 54 Q61 58 65 54" stroke="#366294" stroke-width="2.2" stroke-linecap="round" fill="none"/>`
    : s === 'success'
      ? `<path d="M39 54 Q43 49 47 54" stroke="#2D74B3" stroke-width="2.4" stroke-linecap="round" fill="none"/>
         <path d="M57 54 Q61 49 65 54" stroke="#2D74B3" stroke-width="2.4" stroke-linecap="round" fill="none"/>`
      : `<g class="neko-eyes">
           <ellipse cx="43" cy="53" rx="3.8" ry="4.8" fill="#3B8CD4"/>
           <circle cx="44.2" cy="51.4" r="1.4" fill="#F4F8FF"/>
           <ellipse cx="61" cy="53" rx="3.8" ry="4.8" fill="#3B8CD4"/>
           <circle cx="62.2" cy="51.4" r="1.4" fill="#F4F8FF"/>
         </g>`

  const mouthMarkup = s === 'error'
    ? `<path d="M49 62 Q52 59 55 62" stroke="#9B6E75" stroke-width="1.8" stroke-linecap="round" fill="none"/>`
    : `<path d="M48 61 Q50 63.5 52 61 Q54 63.5 56 61" stroke="#6E829C" stroke-width="1.6" stroke-linecap="round" fill="none"/>`

  const propMarkup = s === 'rendering'
    ? `<circle cx="52" cy="52" r="46" fill="none" stroke="#82C8F4" stroke-width="1.6" stroke-dasharray="10 8" class="neko-halo"/>`
    : s === 'success'
      ? `<path d="M84 22 L86 27 L91 29 L86 31 L84 36 L82 31 L77 29 L82 27 Z" fill="#C6D8FF"/>`
      : s === 'sleepy'
        ? `<text x="79" y="27" fill="#B5C7DB" font-size="10" font-weight="700">Zzz</text>`
        : s === 'error'
          ? `<circle cx="84" cy="24" r="5" fill="#DC7B7B"/>`
          : ''

  return `<svg viewBox="0 0 104 104" width="88" height="88" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Nachoneko Studio Assistant (${s})">
    ${propMarkup}
    <g class="neko-float">
      <!-- Back silver hair -->
      <path d="M24 54 C24 30 36 20 52 20 C68 20 80 30 80 54 L83 78 C75 82 64 84 52 84 C40 84 29 82 21 78 Z" fill="#C7D3E3"/>
      <!-- Cat ears -->
      <path d="M27 38 L22 14 L42 26 Z" fill="#DCE5F0" stroke="#9BB0C9" stroke-width="1.4"/>
      <path d="M29 33 L25 19 L38 27 Z" fill="#B7DDF8" fill-opacity="0.65"/>
      <path d="M77 38 L82 14 L62 26 Z" fill="#DCE5F0" stroke="#9BB0C9" stroke-width="1.4"/>
      <path d="M75 33 L79 19 L66 27 Z" fill="#B7DDF8" fill-opacity="0.65"/>
      <!-- Face -->
      <ellipse cx="52" cy="52" rx="22" ry="20" fill="#F8F5F4"/>
      <!-- Soft blush -->
      <ellipse cx="37" cy="58" rx="3.8" ry="2" fill="#E8A9B8" fill-opacity="0.42"/>
      <ellipse cx="67" cy="58" rx="3.8" ry="2" fill="#E8A9B8" fill-opacity="0.42"/>
      ${eyeMarkup}
      ${mouthMarkup}
      <!-- Front silver bangs -->
      <path d="M28 48 C30 28 42 22 52 22 C62 22 74 28 76 48 C70 38 62 34 56 42 C53 34 47 34 44 42 C38 35 32 39 28 48 Z" fill="#DCE5F0"/>
      <!-- Blue-white collar & ribbon -->
      <path d="M36 74 L52 80 L68 74 L73 90 L31 90 Z" fill="#F4F8FF" stroke="#82C8F4" stroke-width="1.4"/>
      <path d="M44 76 L52 81 L60 76 L57 86 L47 86 Z" fill="#82C8F4"/>
      <circle cx="52" cy="79" r="2.6" fill="#DCE5F0"/>
    </g>
  </svg>`
}
