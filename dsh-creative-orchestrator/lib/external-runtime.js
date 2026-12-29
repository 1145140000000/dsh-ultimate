import { spawn } from 'node:child_process'

// Optional local runtimes. The core plugin stays Node-builtins-only; these are
// discovered at runtime and are never installed or downloaded automatically.
export const RUNTIME_CATALOG = Object.freeze([
  { id:'ffmpeg', label:'FFmpeg', command:'ffmpeg', args:['-version'], groups:['video','audio'], requiredFor:['video-export','audio-export'], purpose:'视频编码、滤镜、混流、音频母带与格式转换' },
  { id:'ffprobe', label:'FFprobe', command:'ffprobe', args:['-version'], groups:['video','audio'], requiredFor:['media-inspection'], purpose:'媒体元数据、时长、流信息与技术检查' },
  { id:'chromium', label:'Chromium', command:'chromium', args:['--version'], groups:['render'], requiredFor:['browser-render'], purpose:'HTML/SVG/WebGL 确定性浏览器渲染' },
  { id:'python', label:'Python', command:'python3', args:['--version'], groups:['ai','media'], requiredFor:['python-tools'], purpose:'AI 工具、媒体分析与自动化脚本' },
  { id:'blender', label:'Blender', command:'blender', args:['--version'], groups:['3d'], requiredFor:['3d-render'], purpose:'3D 场景、动画、离线渲染与批处理' },
  { id:'imagemagick', label:'ImageMagick', command:'magick', args:['-version'], groups:['image'], requiredFor:['image-pipeline'], purpose:'图像批处理、缩放、合成与格式转换' },
  { id:'sox', label:'SoX', command:'sox', args:['--version'], groups:['audio'], requiredFor:['audio-processing'], purpose:'音频格式转换、采样率与基础处理' },
  { id:'rubberband', label:'Rubber Band', command:'rubberband', args:['--version'], groups:['audio'], requiredFor:['time-stretch'], purpose:'高质量变速变调与节奏对齐' },
  { id:'yt-dlp', label:'yt-dlp', command:'yt-dlp', args:['--version'], groups:['ingest'], requiredFor:['online-ingest'], purpose:'经授权的网络媒体下载与元数据读取' },
  { id:'whisper', label:'Whisper', command:'whisper', args:['--help'], groups:['speech','ai'], requiredFor:['asr'], purpose:'语音识别、字幕与转录' },
  { id:'whisperx', label:'WhisperX', command:'whisperx', args:['--help'], groups:['speech','ai'], requiredFor:['word-aligned-asr'], purpose:'词级时间戳、说话人分离与对齐字幕' },
  { id:'demucs', label:'Demucs', command:'demucs', args:['--help'], groups:['audio','ai'], requiredFor:['stem-separation'], purpose:'人声、鼓、贝斯与伴奏分轨' },
  { id:'scenedetect', label:'PySceneDetect', command:'scenedetect', args:['--version'], groups:['video','ai'], requiredFor:['scene-detection'], purpose:'镜头边界与场景分段分析' },
  { id:'realesrgan', label:'Real-ESRGAN', command:'realesrgan-ncnn-vulkan', args:['-h'], groups:['image','ai'], requiredFor:['image-upscale'], purpose:'图像超分辨率与细节增强' },
  { id:'rife', label:'RIFE', command:'rife-ncnn-vulkan', args:['-h'], groups:['video','ai'], requiredFor:['frame-interpolation'], purpose:'视频补帧与帧率提升' },
  { id:'inkscape', label:'Inkscape', command:'inkscape', args:['--version'], groups:['image','vector'], requiredFor:['svg-rasterize'], purpose:'SVG 编辑、批量导出与矢量转换' },
  { id:'krita', label:'Krita', command:'krita', args:['--version'], groups:['image','paint'], requiredFor:['illustration-editing'], purpose:'数字绘画与分层图像处理' },
  { id:'natron', label:'Natron', command:'Natron', args:['--version'], groups:['compositing'], requiredFor:['node-compositing'], purpose:'节点式合成与视觉特效' },
  { id:'opentimelineio', label:'OpenTimelineIO', command:'otioconvert', args:['--version'], groups:['editing','interchange'], requiredFor:['timeline-interchange'], purpose:'跨剪辑软件时间线交换与转换' },
  { id:'docker', label:'Docker', command:'docker', args:['--version'], groups:['runtime','deployment'], requiredFor:['isolated-services'], purpose:'可选隔离服务部署与运行' },
  { id:'git', label:'Git', command:'git', args:['--version'], groups:['developer','automation'], requiredFor:['source-sync'], purpose:'版本管理与工作流资源同步' },
  { id:'espeak-ng', label:'eSpeak NG', command:'espeak-ng', args:['--version'], groups:['speech'], requiredFor:['offline-tts'], purpose:'离线语音合成与占位旁白' },
  { id:'node', label:'Node.js', command:process.execPath, args:['--version'], groups:['runtime'], requiredFor:['plugin-runtime'], purpose:'插件运行时与自动化脚本' },
  { id:'gemini-cli', label:'Gemini CLI', command:'gemini', args:['--version'], groups:['ai','agent','cli'], requiredFor:['headless-ai-channel'], purpose:'可选无交互 Headless AI 补充通道（-p --output-format json / stream-json），低 Token 开销推理与代码/文档分析' },
])

export const SERVICE_CATALOG = Object.freeze([
  { id:'comfyui', label:'ComfyUI', category:'image-video-generation', protocol:'http', defaultUrl:'http://127.0.0.1:8188', capabilities:['image-generation','workflow-execution','image-to-video'], optional:true, credentialPolicy:'credentials supplied by host adapter; never persist secrets in plugin settings' },
  { id:'ollama', label:'Ollama', category:'local-llm', protocol:'http', defaultUrl:'http://127.0.0.1:11434', capabilities:['local-chat','embeddings','model-list'], optional:true, credentialPolicy:'local endpoint; model availability must be queried' },
  { id:'openai-compatible', label:'OpenAI-compatible API', category:'llm', protocol:'https', defaultUrl:null, capabilities:['chat-completions','embeddings','structured-output'], optional:true, credentialPolicy:'API key must be injected by host secret provider' },
  { id:'stable-diffusion-webui', label:'Stable Diffusion WebUI', category:'image-generation', protocol:'http', defaultUrl:'http://127.0.0.1:7860', capabilities:['txt2img','img2img','upscale'], optional:true, credentialPolicy:'local API; confirm auth and model before use' },
  { id:'whisper-server', label:'Whisper server', category:'speech-recognition', protocol:'http', defaultUrl:null, capabilities:['asr','timestamps','subtitles'], optional:true, credentialPolicy:'endpoint auth belongs to host adapter' },
  { id:'tts-provider', label:'TTS provider', category:'speech-synthesis', protocol:'https', defaultUrl:null, capabilities:['tts','voice-cloning-if-authorized'], optional:true, credentialPolicy:'use host secret store; voice rights must be verified' },
  { id:'davinci-resolve', label:'DaVinci Resolve', category:'editing', protocol:'local-api-or-script', defaultUrl:null, capabilities:['timeline-assembly','color-grading','delivery'], optional:true, credentialPolicy:'requires explicit local scripting/API adapter' },
  { id:'after-effects', label:'Adobe After Effects', category:'motion-graphics', protocol:'local-api-or-mcp', defaultUrl:null, capabilities:['compositions','expressions','render-queue'], optional:true, credentialPolicy:'requires discovered AE/MCP tools and explicit approval' },
  { id:'audacity', label:'Audacity', category:'audio-editing', protocol:'local-api-or-script', defaultUrl:null, capabilities:['waveform-editing','audio-analysis','batch-processing'], optional:true, credentialPolicy:'requires supported scripting interface' },
  { id:'blender', label:'Blender', category:'3d', protocol:'local-cli', defaultUrl:null, capabilities:['scene-generation','animation','rendering'], optional:true, credentialPolicy:'local process; sandbox output paths' },
  { id:'huggingface', label:'Hugging Face', category:'model-ecosystem', protocol:'https', defaultUrl:'https://huggingface.co', capabilities:['model-discovery','model-download'], optional:true, credentialPolicy:'network access and model license review required' },
  { id:'github', label:'GitHub', category:'developer-ecosystem', protocol:'https', defaultUrl:'https://api.github.com', capabilities:['repository-discovery','release-checks'], optional:true, credentialPolicy:'use host connector/token; read-only by default' },
  { id:'deepseek', label:'DeepSeek API', category:'llm', protocol:'https', defaultUrl:'https://api.deepseek.com', capabilities:['chat-completions','reasoning','structured-output'], optional:true, credentialPolicy:'OpenAI-compatible adapter; host secret provider only' },
  { id:'openrouter', label:'OpenRouter', category:'model-router', protocol:'https', defaultUrl:'https://openrouter.ai/api/v1', capabilities:['multi-provider-chat','model-routing'], optional:true, credentialPolicy:'host secret provider; provider/model licensing still applies' },
  { id:'gemini', label:'Google Gemini API', category:'multimodal-model', protocol:'https', defaultUrl:'https://generativelanguage.googleapis.com', capabilities:['multimodal-chat','image-understanding','video-understanding'], optional:true, credentialPolicy:'requires provider-specific adapter and host secret provider' },
  { id:'anthropic', label:'Anthropic API', category:'llm', protocol:'https', defaultUrl:'https://api.anthropic.com', capabilities:['messages','vision','tool-use'], optional:true, credentialPolicy:'requires provider-specific adapter and host secret provider' },
  { id:'replicate', label:'Replicate', category:'model-inference', protocol:'https', defaultUrl:'https://api.replicate.com', capabilities:['hosted-model-inference','image-video-audio-generation'], optional:true, credentialPolicy:'network task creation; host secret provider; model license review' },
  { id:'fal', label:'fal.ai', category:'media-inference', protocol:'https', defaultUrl:'https://fal.run', capabilities:['image-generation','video-generation','upscale'], optional:true, credentialPolicy:'network task creation; host secret provider' },
  { id:'elevenlabs', label:'ElevenLabs', category:'speech', protocol:'https', defaultUrl:'https://api.elevenlabs.io', capabilities:['tts','speech-to-speech','sound-effects'], optional:true, credentialPolicy:'voice rights and host-managed credentials required' },
  { id:'stability', label:'Stability AI', category:'image-generation', protocol:'https', defaultUrl:'https://api.stability.ai', capabilities:['image-generation','upscale','edit'], optional:true, credentialPolicy:'host secret provider; review output license and policy' },
])

const BASENAME_RE = /^[a-zA-Z0-9._+-]{1,128}$/
const MAX_OUTPUT_BYTES = 256 * 1024
const DEFAULT_CACHE_TTL_MS = 30_000
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1'])
const probeCache = new Map()

function safeCommand(value, fallback) {
  if (value == null) return { ok: true, command: fallback }
  if (typeof value !== 'string') return { ok: false, error: 'override command must be a plain basename without path separators', command: String(value).slice(0, 128) }
  const trimmed = value.trim()
  if (!trimmed) return { ok: true, command: fallback }
  if (trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('\0') || trimmed === '.' || trimmed === '..' || !BASENAME_RE.test(trimmed)) {
    return { ok: false, error: 'override command must be a plain basename without path separators', command: trimmed.slice(0, 128) }
  }
  return { ok: true, command: trimmed }
}

function cloneProbePayload(payload, cached) {
  return {
    ...payload,
    cached,
    results: payload.results.map(item => ({ ...item, groups: [...item.groups], requiredFor: [...item.requiredFor] })),
  }
}

function runCommandAsync(command, args, { timeout, maxBuffer = MAX_OUTPUT_BYTES } = {}) {
  return new Promise(resolve => {
    let settled = false
    let timedOut = false
    let stdout = ''
    let stderr = ''
    let stdoutBytes = 0
    let stderrBytes = 0
    let timer = null
    let child = null

    const finish = result => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      resolve(result)
    }

    try {
      child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, shell: false })
    } catch (error) {
      finish({ status: null, stdout: '', stderr: '', error })
      return
    }

    timer = setTimeout(() => {
      timedOut = true
      try { child.kill('SIGTERM') } catch {}
      finish({ status: null, stdout, stderr, signal: 'SIGTERM', error: Object.assign(new Error(`timed out after ${timeout}ms`), { code: 'ETIMEDOUT' }) })
    }, timeout)

    child.stdout?.on('data', chunk => {
      if (stdoutBytes >= maxBuffer) return
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      const slice = buf.subarray(0, maxBuffer - stdoutBytes)
      stdoutBytes += slice.length
      stdout += slice.toString('utf8')
    })
    child.stderr?.on('data', chunk => {
      if (stderrBytes >= maxBuffer) return
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      const slice = buf.subarray(0, maxBuffer - stderrBytes)
      stderrBytes += slice.length
      stderr += slice.toString('utf8')
    })
    child.on('error', error => {
      finish({ status: null, stdout, stderr, error })
    })
    child.on('close', (code, signal) => {
      if (timedOut) {
        finish({ status: code, stdout, stderr, signal: signal || 'SIGTERM', error: Object.assign(new Error(`timed out after ${timeout}ms`), { code: 'ETIMEDOUT' }) })
        return
      }
      finish({ status: code, stdout, stderr, signal })
    })
  })
}

function normalizeHostname(rawHostname) {
  return String(rawHostname || '').trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '')
}

function isLoopbackHost(hostname) {
  const host = normalizeHostname(hostname)
  if (LOOPBACK_HOSTS.has(host) || host.endsWith('.localhost')) return true
  if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true
  return false
}

function isPrivateOrReservedHost(hostname) {
  const host = normalizeHostname(hostname)
  if (!host) return true
  if (isLoopbackHost(host)) return true
  if (host === '0.0.0.0' || host === '::' || host === '0:0:0:0:0:0:0:0' || host === '0:0:0:0:0:0:0:1' || host === 'metadata.google.internal') return true
  if (host.endsWith('.local') || host.endsWith('.internal')) return true
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) return true
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4) {
    const a = Number(ipv4[1]), b = Number(ipv4[2])
    if (a === 0 || a === 10 || a === 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 100 && b >= 64 && b <= 127) return true
    return false
  }
  if (host.includes(':')) {
    if (host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) return true
    const mapped = host.match(/^(?:0{1,4}:){0,5}ffff:(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/) || host.match(/^::ffff:(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
    if (mapped) return isPrivateOrReservedHost(`${mapped[1]}.${mapped[2]}.${mapped[3]}.${mapped[4]}`)
    const mappedHex = host.match(/^(?:0{1,4}:){0,5}ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/) || host.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/)
    if (mappedHex) {
      const hi = parseInt(mappedHex[1], 16)
      const lo = parseInt(mappedHex[2], 16)
      return isPrivateOrReservedHost(`${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`)
    }
  }
  return false
}

export function clearExternalRuntimeProbeCache() {
  probeCache.clear()
}

export function listExternalRuntimes() {
  return RUNTIME_CATALOG.map(item => ({ ...item, args:[...item.args], groups:[...item.groups], requiredFor:[...item.requiredFor] }))
}

export function listExternalServices() {
  return SERVICE_CATALOG.map(item => ({ ...item, capabilities:[...item.capabilities] }))
}

export async function probeExternalRuntimes({ overrides = {}, timeoutMs = 2500, runner = null, cacheTtlMs = DEFAULT_CACHE_TTL_MS, useCache = true } = {}) {
  const timeout = Math.max(250, Math.min(10000, Number(timeoutMs) || 2500))
  const ttl = Math.max(0, Math.min(10 * 60 * 1000, Number.isFinite(Number(cacheTtlMs)) ? Number(cacheTtlMs) : DEFAULT_CACHE_TTL_MS))
  const canCache = Boolean(useCache && runner === null && ttl > 0)
  const overrideEntries = overrides && typeof overrides === 'object' ? Object.entries(overrides).sort(([a], [b]) => a.localeCompare(b)) : []
  const cacheKey = canCache ? JSON.stringify({ timeout, overrideEntries }) : null
  if (cacheKey && probeCache.has(cacheKey)) {
    const cached = probeCache.get(cacheKey)
    if (Date.now() - cached.at < ttl) return cloneProbePayload(cached.payload, true)
    probeCache.delete(cacheKey)
  }

  const exec = runner || runCommandAsync
  const results = await Promise.all(RUNTIME_CATALOG.map(async item => {
    const checked = safeCommand(overrides?.[item.id], item.command)
    const started = Date.now()
    if (!checked.ok) {
      return {
        id: item.id,
        label: item.label,
        command: checked.command,
        status: 'rejected',
        available: false,
        timedOut: false,
        error: checked.error,
        durationMs: Date.now() - started,
        groups: [...item.groups],
        requiredFor: [...item.requiredFor],
      }
    }
    const command = checked.command
    let result
    try {
      result = await exec(command, item.args, { encoding:'utf8', timeout, windowsHide:true, maxBuffer:MAX_OUTPUT_BYTES, shell:false })
    } catch (error) {
      return { id:item.id, label:item.label, command, status:'error', available:false, timedOut:false, error:String(error?.message || error).slice(0,240), durationMs:Date.now()-started, groups:[...item.groups], requiredFor:[...item.requiredFor] }
    }
    const timedOut = Boolean(result?.error?.code === 'ETIMEDOUT' || (result?.signal === 'SIGTERM' && result?.error))
    const output = String(result?.stdout || result?.stderr || '').trim().split(/\r?\n/).slice(0,3).join('\n').slice(0,500)
    const available = !result?.error && result?.status === 0
    return {
      id:item.id,
      label:item.label,
      command,
      status:available?'available':timedOut?'timeout':result?.error?.code==='ENOENT'?'not-installed':'unavailable',
      available,
      timedOut,
      ...(output?{version:output}:{}),
      ...(result?.error?{error:String(result.error.message || result.error).slice(0,240)}:{}),
      ...(Number.isInteger(result?.status)?{exitCode:result.status}:{}),
      durationMs:Date.now()-started,
      groups:[...item.groups],
      requiredFor:[...item.requiredFor],
    }
  }))

  const payload = {
    probedAt: new Date().toISOString(),
    timeoutMs: timeout,
    total: results.length,
    available: results.filter(x => x.available).length,
    missing: results.filter(x => x.status === 'not-installed').length,
    results,
  }
  if (cacheKey) probeCache.set(cacheKey, { at: Date.now(), payload })
  return cloneProbePayload(payload, false)
}

export function validateExternalServiceEndpoint(serviceId, endpoint) {
  const service = SERVICE_CATALOG.find(item => item.id === serviceId)
  if (!service) return { ok:false, error:'unknown service id' }
  if (endpoint == null || endpoint === '') return { ok:true, serviceId, endpoint:service.defaultUrl, configured:false, note:'catalog entry only; endpoint has not been tested' }
  if (typeof endpoint !== 'string' || endpoint.length > 2048) return { ok:false, error:'endpoint must be a string up to 2048 characters' }
  let parsed
  try { parsed = new URL(endpoint) } catch { return { ok:false, error:'invalid endpoint URL' } }
  if (!['http:','https:'].includes(parsed.protocol)) return { ok:false, error:'only http/https endpoints are accepted by this catalog validator' }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return { ok:false, error:'credentials, query strings and fragments must not be embedded in endpoints' }
  if (!['http', 'https'].includes(service.protocol)) return { ok:false, error:`service "${serviceId}" declares protocol "${service.protocol}" and does not accept http/https endpoints` }
  if (service.protocol === 'https' && parsed.protocol !== 'https:') return { ok:false, error:`endpoint protocol "${parsed.protocol.replace(/:$/, '')}" does not match declared service protocol "https"` }
  const allowsLocalDefault = service.protocol === 'http' && typeof service.defaultUrl === 'string' && (() => { try { return isLoopbackHost(new URL(service.defaultUrl).hostname) } catch { return false } })()
  if (isPrivateOrReservedHost(parsed.hostname)) {
    if (!(allowsLocalDefault && isLoopbackHost(parsed.hostname))) {
      return { ok:false, error:'private, loopback, or reserved endpoint addresses are not allowed' }
    }
  }
  return { ok:true, serviceId, endpoint:parsed.origin + parsed.pathname.replace(/\/$/, ''), configured:true, tested:false, note:'syntax validated only; connection and authentication have not been verified' }
}

const GEMINI_OUTPUT_FORMATS = new Set(['text', 'json', 'stream-json'])

export function buildGeminiCliArgs({ prompt, outputFormat = 'json', model = null, includeDirs = [] } = {}) {
  const cleanPrompt = String(prompt ?? '').trim()
  if (!cleanPrompt) return { ok: false, error: 'prompt must be a non-empty string' }
  const fmt = String(outputFormat || 'json').trim().toLowerCase()
  if (!GEMINI_OUTPUT_FORMATS.has(fmt)) {
    return { ok: false, error: `unsupported outputFormat "${fmt}"; expected text, json, or stream-json` }
  }
  const args = ['-p', cleanPrompt, '--output-format', fmt]
  if (model != null && String(model).trim()) {
    const m = String(model).trim()
    if (!/^[a-zA-Z0-9._:-]{1,128}$/.test(m)) {
      return { ok: false, error: 'model identifier contains invalid characters' }
    }
    args.push('-m', m)
  }
  if (Array.isArray(includeDirs) && includeDirs.length > 0) {
    const dirs = includeDirs.map(d => String(d ?? '').trim()).filter(Boolean)
    if (dirs.some(d => d.includes('\0'))) {
      return { ok: false, error: 'includeDirs must not contain null bytes' }
    }
    if (dirs.length > 0) args.push('--include-directories', dirs.join(','))
  }
  return { ok: true, command: 'gemini', args, outputFormat: fmt }
}

export async function runGeminiCliHeadless({
  prompt,
  outputFormat = 'json',
  model = null,
  includeDirs = [],
  command = 'gemini',
  timeoutMs = 60_000,
  runner = null,
} = {}) {
  const cmdChecked = safeCommand(command, 'gemini')
  if (!cmdChecked.ok) return { ok: false, status: 'rejected', error: cmdChecked.error }
  const built = buildGeminiCliArgs({ prompt, outputFormat, model, includeDirs })
  if (!built.ok) return { ok: false, status: 'invalid-args', error: built.error }

  const timeout = Math.max(500, Math.min(300_000, Number(timeoutMs) || 60_000))
  const exec = runner || runCommandAsync
  let result
  try {
    result = await exec(cmdChecked.command, built.args, { encoding: 'utf8', timeout, windowsHide: true, maxBuffer: MAX_OUTPUT_BYTES, shell: false })
  } catch (error) {
    return { ok: false, status: error?.code === 'ENOENT' ? 'missing-gemini-cli' : 'error', error: String(error?.message || error).slice(0, 240) }
  }

  if (result?.error?.code === 'ENOENT') {
    return { ok: false, status: 'missing-gemini-cli', error: 'gemini CLI is not installed or not in PATH', args: built.args }
  }
  if (result?.error?.code === 'ETIMEDOUT' || (result?.signal === 'SIGTERM' && result?.error)) {
    return { ok: false, status: 'timeout', error: `gemini CLI timed out after ${timeout}ms` }
  }
  if (result?.error || result?.status !== 0) {
    return {
      ok: false,
      status: 'failed',
      exitCode: Number.isInteger(result?.status) ? result.status : null,
      error: String(result?.error?.message || result?.stderr || 'gemini CLI exited with non-zero status').slice(0, 400),
    }
  }

  const raw = String(result?.stdout || '').trim()
  if (built.outputFormat === 'json') {
    try {
      return { ok: true, status: 'ok', outputFormat: 'json', data: JSON.parse(raw), raw }
    } catch {
      return { ok: false, status: 'invalid-json', error: 'gemini CLI did not return valid JSON', raw: raw.slice(0, 500) }
    }
  }
  return { ok: true, status: 'ok', outputFormat: built.outputFormat, raw }
}
