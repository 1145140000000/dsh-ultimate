/**
 * Open-Source Environment Doctor (`dsh-studio doctor` & `creative_studio_doctor`).
 *
 * Checks core + optional animation stack runtimes (`node`, `ffmpeg`, `ffprobe`,
 * `chromium`, `python3`, `blender`, `demucs`, `whisperx`, `@motion-canvas/core`)
 * and `mediaRoots` writability, returning actionable OS-specific install commands.
 */

import { access, constants } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { probeExternalRuntimes } from './external-runtime.js'
import { resolveChromiumExecutable } from './chromium-discovery.js'
import { resolvePipelineMode } from './pipeline-mode.js'
import { probeLinuxEnhanceTools } from './linux-enhance-bridge.js'

const __doctorDir = dirname(fileURLToPath(import.meta.url))
const __packageRoot = resolve(__doctorDir, '..')
const __repoRoot = resolve(__doctorDir, '../..')

const INSTALL_HINTS = Object.freeze({
  ffmpeg: {
    linux: 'sudo apt-get install -y ffmpeg',
    darwin: 'brew install ffmpeg',
    win32: 'winget install Gyan.FFmpeg',
  },
  ffprobe: {
    linux: 'sudo apt-get install -y ffmpeg',
    darwin: 'brew install ffmpeg',
    win32: 'winget install Gyan.FFmpeg',
  },
  chromium: {
    linux: 'sudo apt-get install -y chromium || sudo apt-get install -y chromium-browser',
    darwin: 'brew install --cask chromium',
    win32: 'winget install Google.Chrome',
  },
  python: {
    linux: 'sudo apt-get install -y python3 python3-pip',
    darwin: 'brew install python',
    win32: 'winget install Python.Python.3.12',
  },
  blender: {
    linux: 'sudo apt-get install -y blender  # or download from blender.org',
    darwin: 'brew install --cask blender',
    win32: 'winget install BlenderFoundation.Blender',
  },
  demucs: {
    linux: 'pip install demucs',
    darwin: 'pip install demucs',
    win32: 'pip install demucs',
  },
  whisperx: {
    linux: 'pip install whisperx',
    darwin: 'pip install whisperx',
    win32: 'pip install whisperx',
  },
  'motion-canvas': {
    linux: 'npm install @motion-canvas/core @motion-canvas/2d @motion-canvas/vite-plugin',
    darwin: 'npm install @motion-canvas/core @motion-canvas/2d @motion-canvas/vite-plugin',
    win32: 'npm install @motion-canvas/core @motion-canvas/2d @motion-canvas/vite-plugin',
  },
})

export async function runStudioDoctor({
  mediaRoots = [],
  overrides = {},
  chromiumPath = null,
  platform = process.platform,
  pipelineMode = undefined,
  visibleToolCount = null,
  searchKeyConfigured = null,
  colabConfigured = null,
  repoRoot = __repoRoot,
  packageRoot = __packageRoot,
} = {}) {
  const probe = await probeExternalRuntimes({ overrides, timeoutMs: 2500 })
  const byId = Object.fromEntries(probe.results.map(r => [r.id, r]))
  const requestedChromium = overrides.chromiumPath || overrides.chromium || chromiumPath || process.env.DSH_CHROMIUM_PATH || 'chromium'
  const chromiumExe = resolveChromiumExecutable(requestedChromium) || null
  if (chromiumExe && byId.chromium) {
    byId.chromium = { ...byId.chromium, available: true, status: 'available', command: chromiumExe }
  } else if (!chromiumExe && byId.chromium) {
    byId.chromium = { ...byId.chromium, available: false, status: 'not-found', command: null }
  }

  const osKey = platform === 'darwin' ? 'darwin' : platform === 'win32' ? 'win32' : 'linux'
  const backendInfo = resolveRenderBackendProbe(chromiumExe)
  const renderBackend = backendInfo.renderBackend
  const glRenderer = backendInfo.glRenderer
  const renderBackendWarning = backendInfo.warning
  const warnings = renderBackendWarning ? [renderBackendWarning] : []
  const checks = ['ffmpeg', 'ffprobe', 'chromium', 'python', 'blender', 'demucs', 'whisperx'].map(id => {
    const r = byId[id] || { id, available: false, status: 'not-installed' }
    const required = id === 'ffmpeg' || id === 'ffprobe' || id === 'chromium'
    return {
      id,
      required,
      available: Boolean(r.available),
      status: r.status,
      command: r.command || id,
      version: r.version || null,
      installHint: r.available ? null : (INSTALL_HINTS[id]?.[osKey] || null),
    }
  })

  const rootChecks = []
  for (const dir of (Array.isArray(mediaRoots) ? mediaRoots : [])) {
    let readable = false
    let writable = false
    try {
      await access(dir, constants.R_OK)
      readable = true
    } catch {}
    try {
      await access(dir, constants.W_OK)
      writable = true
    } catch {}
    rootChecks.push({ path: dir, readable, writable })
  }

  let fontListOut = ''
  try { fontListOut = execFileSync('fc-list', [':', 'family'], { timeout: 2000, encoding: 'utf8' }) } catch {}
  const hasCjkFont = /noto sans cjk|pingfang|source han|wenquanyi|yahei/i.test(fontListOut)
  const hasFiraSans = /fira sans|inter/i.test(fontListOut)
  const fontStatus = {
    checked: Boolean(fontListOut),
    hasCjkFont,
    hasFiraSans,
    warning: fontListOut && !hasCjkFont ? '未检测到 Noto Sans CJK 等中文字体（Colab/精简容器常见），跨端拼帧可能出现字形回退，建议整片同环境渲染。' : null,
  }
  const missingRequired = checks.filter(c => c.required && !c.available).map(c => c.id)
  const readyEngines = {
    'threejs-webgl': Boolean(byId.chromium?.available && byId.ffmpeg?.available),
    'chromium-webgl': Boolean(byId.chromium?.available && byId.ffmpeg?.available),
    'python-anim': Boolean(byId.python?.available && byId.ffmpeg?.available),
    'blender-cycles': Boolean(byId.blender?.available && byId.ffmpeg?.available),
    'motion-canvas': false, // requires @motion-canvas/core in project
  }

  const shaderEnv = {
    glslEsTarget: '300 es',
    webCodecsReady: Boolean(byId.chromium?.available),
    webglReady: Boolean(byId.chromium?.available),
    cpuFallbackNote: byId.chromium?.available
      ? 'Chromium 可用于无头 WebGL2 / GLSL ES 3.00 渲染；无 GPU 环境自动回退 SwiftShader/CPU。'
      : '未检测到 Chromium，WebGL2 / WebCodecs 后处理管线暂不可用。',
  }
  const blenderQa = {
    rulesModule: 'lib/blender-scene-qa.js',
    blenderInstalled: Boolean(byId.blender?.available),
    coordinateSystem: 'Z-up',
    unit: 'meters',
  }

  // Version alignment, deployment layout & builtin module importability (single package:
  // atomstudy / svg-motion ship inside this package under modules/, no sibling plugins)
  let rootVersion = null
  let orchVersion = null
  let svgMotionVersion = null
  try { rootVersion = readFileSync(resolve(repoRoot, 'VERSION'), 'utf8').trim() || null } catch {}
  try { orchVersion = JSON.parse(readFileSync(resolve(packageRoot, 'package.json'), 'utf8')).version || null } catch {}
  if (!orchVersion) {
    try { orchVersion = JSON.parse(readFileSync(resolve(repoRoot, 'dsh-creative-orchestrator/package.json'), 'utf8')).version || null } catch {}
  }
  // Builtin modules have no own package.json/version; they ship with this package.
  svgMotionVersion = orchVersion
  const hasRootVersion = Boolean(rootVersion)
  const deploymentLayout = hasRootVersion ? 'monorepo' : 'installed-package'
  const effectiveVersion = orchVersion || svgMotionVersion || null
  const aligned = hasRootVersion
    ? Boolean(orchVersion && rootVersion === orchVersion)
    : Boolean(effectiveVersion && (!svgMotionVersion || !orchVersion || orchVersion === svgMotionVersion))
  const versionInfo = {
    deploymentLayout,
    rootVersion,
    orchestratorVersion: orchVersion,
    svgMotionVersion,
    aligned,
  }

  const siblingTargets = [
    'modules/svg-motion/quality-gate.js',
    'modules/svg-motion/distill.js',
    'modules/svg-motion/chat-ui-presets.js',
    'modules/svg-motion/ae-workflow-catalog.js',
    'modules/svg-motion/semantic-motion-mapper.js',
    'modules/atomstudy/src/moodreel-distill.js',
  ]
  const siblingImports = siblingTargets.map(rel => ({
    module: rel,
    exists: existsSync(resolve(packageRoot, rel))
      || existsSync(resolve(repoRoot, 'dsh-creative-orchestrator', rel)),
  }))
  const allSiblingsPresent = siblingImports.every(s => s.exists)

  let audioFetchAvailable = false
  try {
    execFileSync('yt-dlp', ['--version'], { timeout: 1500, stdio: ['ignore', 'pipe', 'pipe'] })
    audioFetchAvailable = true
  } catch {}

  const resolvedMode = resolvePipelineMode(pipelineMode)
  const effectiveSearchKey = searchKeyConfigured !== null
    ? Boolean(searchKeyConfigured)
    : Boolean(process.env.DEEPSEEK_API_KEY && process.env.DEEPSEEK_API_KEY.trim())
  const effectiveColab = colabConfigured !== null
    ? Boolean(colabConfigured)
    : Boolean(process.env.DSH_COLAB_ENDPOINT && process.env.DSH_COLAB_ENDPOINT.trim())

  const capabilities = {
    searchKeyConfigured: effectiveSearchKey,
    audioFetchAvailable,
    blenderAvailable: Boolean(byId.blender?.available),
    colabConfigured: effectiveColab,
  }
  const orchestratorGuidedToolCount = 8
  const ecosystemGuidedToolCount = 24 // measured guided surface: 8 orchestrator core + 1 builtin atomstudy (atomstudy_moodreel_distill) + 15 builtin svg-motion
  const surface = {
    pipelineMode: resolvedMode,
    visibleToolCount: Number.isInteger(visibleToolCount) ? visibleToolCount : (resolvedMode === 'guided' ? ecosystemGuidedToolCount : null),
    ...(resolvedMode === 'guided'
      ? {
          orchestratorToolCount: orchestratorGuidedToolCount,
          ecosystemGuidedToolCount,
          delegatedSiblingTools: ['atomstudy_moodreel_distill'],
        }
      : {}),
    note: resolvedMode === 'guided'
      ? 'guided 模式单包共注册 24 个工具（orchestrator 核心 8 个 + 内置 atomstudy 模块 1 个 atomstudy_moodreel_distill + 内置 svg-motion 模块 15 个）；studio 模式暴露全量 304 个（279 + 10 + 15）。'
      : 'studio 模式暴露全量注册工具面；外部能力可用性以 capabilities 字段实测为准。',
  }

  return {
    ok: missingRequired.length === 0 && versionInfo.aligned && allSiblingsPresent,
    versionInfo,
    siblingImports,
    allSiblingsPresent,
    surface,
    capabilities,
    linuxCompat: {
      platform,
      chromiumPath: chromiumExe,
      blenderPath: byId.blender?.available ? (byId.blender.command || 'blender') : null,
      cjkFontsDetected: hasCjkFont,
      optionalLinuxTools: probeLinuxEnhanceTools().tools,
    },
    platform,
    requestedChromium,
    resolvedChromium: chromiumExe,
    renderBackend,
    glRenderer,
    renderBackendWarning,
    warnings,
    nodeVersion: process.version,
    missingRequired,
    fontStatus,
    shaderEnv,
    blenderQa,
    readyEngines,
    checks,
    mediaRoots: rootChecks,
    nextActions: [
      ...checks.filter(c => !c.available && c.installHint).map(c => `[${c.required ? 'REQUIRED' : 'OPTIONAL'}] ${c.id}: ${c.installHint}`),
      ...(rootChecks.length === 0 ? ['Configure mediaRoots via creative_setup_apply({profile:"balanced", overrides:{mediaRoots:["/your/media/dir"]}})'] : []),
    ],
  }
}

function resolveRenderBackendProbe(chromiumExe) {
  const forcedBackend = String(process.env.DSH_RENDER_BACKEND || '').trim()
  const forcedSwiftShader = process.env.DSH_FORCE_SWIFTSHADER === '1'
  if (forcedBackend) {
    const isSoftware = forcedSwiftShader || /swiftshader|llvmpipe|softpipe/i.test(forcedBackend)
    return {
      renderBackend: forcedBackend,
      glRenderer: null,
      warning: isSoftware
        ? `SWIFTSHADER_SOFTWARE_RENDER (source=env:DSH_RENDER_BACKEND): forced software/fallback backend (${forcedBackend}).`
        : `RENDER_BACKEND_FORCED (source=env:DSH_RENDER_BACKEND): using forced backend (${forcedBackend}).`,
    }
  }
  if (forcedSwiftShader) {
    return {
      renderBackend: 'swiftshader-software',
      glRenderer: null,
      warning: 'SWIFTSHADER_SOFTWARE_RENDER (source=env:DSH_FORCE_SWIFTSHADER=1): forced software rendering warning.',
    }
  }
  if (!chromiumExe) {
    return {
      renderBackend: 'unknown',
      glRenderer: null,
      warning: 'GL_RENDERER_UNKNOWN: chromium executable not found; unable to probe WebGL renderer.',
    }
  }
  const probeHtml = 'data:text/html,' + encodeURIComponent(
    '<!doctype html><html><body><canvas id="c"></canvas><script>' +
    'try{const gl=document.getElementById("c").getContext("webgl")||document.getElementById("c").getContext("experimental-webgl");' +
    'const ext=gl&&gl.getExtension("WEBGL_debug_renderer_info");' +
    'const r=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):(gl?gl.getParameter(gl.RENDERER):"");' +
    'document.body.textContent="GL_RENDERER:"+String(r||"");}catch(e){document.body.textContent="GL_ERR:"+String(e&&e.message||e);}</script></body></html>'
  )
  try {
    const out = execFileSync(
      chromiumExe,
      ['--headless=new', '--no-sandbox', '--disable-gpu-sandbox', '--disable-dev-shm-usage', '--enable-webgl', '--enable-unsafe-swiftshader', '--dump-dom', probeHtml],
      { timeout: 5000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
    )
    const text = String(out || '')
    const match = text.match(/GL_RENDERER:([^<]*)/)
    const glRenderer = match ? match[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() : ''
    if (!glRenderer) {
      return {
        renderBackend: 'unknown',
        glRenderer: null,
        warning: 'GL_RENDERER_UNKNOWN: headless Chromium probe did not return UNMASKED_RENDERER_WEBGL.',
      }
    }
    if (/swiftshader|llvmpipe|softpipe/i.test(glRenderer)) {
      return {
        renderBackend: 'swiftshader-software',
        glRenderer,
        warning: `SWIFTSHADER_SOFTWARE_RENDER: detected software renderer (${glRenderer}); GPU acceleration unavailable.`,
      }
    }
    return { renderBackend: 'chromium-webgl', glRenderer, warning: null }
  } catch (err) {
    return {
      renderBackend: 'unknown',
      glRenderer: null,
      warning: `GL_RENDERER_PROBE_FAILED: ${String(err?.message || err).slice(0, 180)}`,
    }
  }
}
