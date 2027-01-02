import { clampValue } from './core/spec-engine.js'
import { renderFrameReviewPageHtml, buildStructuredReviewPrompt } from './frame-review-annotator.js'
import { readdir, readFile, writeFile, rename, copyFile, mkdir } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { composeHybrid3dPopoutHtml } from './hybrid-3d-compositor.js'
import { buildGlslShaderHtml, buildOsWindowTunnelHtml, buildSplitGridHtml } from './kinetic-primitives.js'
import { buildSequenceTimelineHtml } from './sequence-composer.js'
import { buildGraphicDesignSpec, composeAppleMotionHtml } from './design-engineer.js'
import { auditHtmlSceneLayout } from './pre-render-audit.js'
import { buildComponentSceneHtml } from './remotion-style-components.js'
import { createServer } from 'node:http'
import { randomBytes, createHash } from 'node:crypto'
import { createTimeline, EASINGS } from './motion-coroutine.js'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { listRegisteredPlugins } from './plugin-registry.js'
import { VIDEO_WORKFLOW_PRESETS, VIDEO_TOOLBOX_CATALOG } from './video-presets.js'
import { diagnoseEnvironment } from './diagnostics.js'
import { runStudioDoctor } from './studio-doctor.js'
import { getEffectsShowcaseCatalog, buildEffectsShowcaseHtml } from './effects-showcase.js'
import { MASTER_COMPONENT_TEMPLATES } from './remotion-style-components.js'
import { AE_SMOOTH_TRANSITIONS, AE_SMOOTH_TRANSITION_IDS } from './ae-smooth-transitions.js'
import { GRID_SHOWCASE_PRESETS } from './style-showcase-composer.js'
import { TRANSITIONS as SVG_MOTION_TRANSITIONS } from '../modules/svg-motion/transitions.js'
import { DARK_THINKING_UI_PRESETS } from '../modules/svg-motion/chat-ui-presets.js'
import { buildToolsPanelHtml } from './tools-panel.js'
import { createEffectCraftJobManager } from './effectcraft-job-manager.js'
import { createPanelExecutionAdapter } from './panel-execution-adapter.js'
import { createColabPanelBackend } from './colab-panel-backend.js'
import {
  buildPanelCatalog,
  resolvePanelCatalogCapabilities,
  getStaticPanelCatalog,
  serializePanelCatalogResponse,
  serializePanelCatalogResponseBuffer,
  attachPanelCatalogSavedValues,
} from './panel-catalog.js'
import { loadAllPanelTemplates, loadAllPanelTemplateInventory } from './panel-template-loader.js'
import { attachPanelProbeResults } from './panel-provenance.js'
import { createRenderJobHistory } from './render-job-history.js'
import { readdirSync } from 'node:fs'
import { listLearningNotes, readLearningNote, ensureSelfLearningDirs } from './self-learning-store.js'
import { createMediaSourceRegistry, evaluateAutoMusicPolicy, classifyVideoPlatformUrl } from './media-sources.js'
import { buildAestheticSearchGuide } from './aesthetic-search-guide.js'
import { CINEMATIC_CAMERA_MOVES, CAMERA_PREVIS_REFERENCE_REPO, buildPrevisCameraPrompt } from './camera-previs-pill.js'
import { buildDeepStudyReport, formatLayeredVideoMd } from '../modules/atomstudy/src/motion-deep-analysis.js'
import { AGENT_RENDER_VERBS, PLATFORM_EXPORT_PRESETS, SELF_REVIEW_CHECKLIST, listFfmpegToolContracts, buildFfmpegContractArgs } from './ffmpeg-tool-contracts.js'
import { JIANYING_ALLOWED_EDIT_OPS } from './jianying-bridge.js'
import { createFrameReviewNote, summarizeReviewNotes, diffSegmentRenderPlan, validatePrecisionDesignSpec } from './segment-cache-and-review.js'
import { BLENDER_LOOKDEV_RULES, validateBlenderSceneSpec, buildBlenderCameraArcAuditPlan } from './blender-scene-qa.js'
import { WEBCHANNEL_EXIT_CODES, resolveWebChannelConfig, buildWebChannelPipelinePlan } from './multi-ai-webchannel.js'
import { createLoopRoundPlan } from './multi-ai-loop.js'

import { sendRenderWebhook } from './im-notifier.js'
import { authorizeWebuiRoute } from './webui-route-policy.js'
import { STUDIO_RULE_TOGGLES, RULE_PRESETS, setRuleToggle, applyRulePreset, listRuleToggles } from './rules-and-prompts.js'
import { createModuleConfigStore } from './module-config-store.js'
import { upsertCliRun, readCliRuns, resolveEffectiveSwitchState } from './cli-run-tracker.js'
import { preflightTranscodeExportSpec } from './export-spec-preflight.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from './stage-scaffold.js'
import { runReelPipeline, formatReelPipelineScorecard } from './reel-pipeline.js'
import { isTestProjectName, validateProjectName, listVideoFolderMapping, deleteVideoProject, clearVideoProjects, summarizeAudioProject } from './project-cleanup.js'
import { CONFIG_GUIDE_CATEGORIES, loadConfigGuide, saveConfigGuide, testConfigGuideConnection, parseKazumiRuleImport } from './config-guide.js'
import { analyzeStagePace } from './pace-review.js'
import { buildToolTaxonomy, exposurePlan, TOOL_SYSTEMS } from './tool-taxonomy.js'
import { defaultThinkingFlow, validateThinkingPlan, ANIMATION_PRINCIPLES_12, RULE_OF_SIX } from './thinking-flow.js'
import { analyzeMusicEmotion } from './music-emotion.js'
import {
  getStudioConfig,
  loadStudioConfig,
  updateStudioConfig,
  listMappedOutputFiles,
  getToolLogs,
  buildCliMappingSnapshot,
  persistRuleToggle,
} from './studio-config-store.js'
// GPT r14-1: classify static-asset-like paths (incl. encoded traversal)
// so they share the 'static asset not found' 404 contract. Decoded value
// is used ONLY for classification, never for filesystem paths.
function isStaticAssetLikePath(rawPath) {
  const original = String(rawPath || '').split(/[?#]/, 1)[0];

  let decoded = original;
  let decodeFailed = false;

  for (let i = 0; i < 4; i += 1) {
    let next;

    try {
      next = decodeURIComponent(decoded);
    } catch {
      decodeFailed = true;
      break;
    }

    if (next === decoded) break;
    decoded = next;
  }

  const looksLikeStaticAsset = (value) =>
    /^\/dsh-[^/\\]+\.(?:js|css)$/i.test(value) ||
    /^\/ui\/static(?:\/|$)/i.test(value);

  if (looksLikeStaticAsset(original) || looksLikeStaticAsset(decoded)) {
    return true;
  }

  const hasDotSegment = decoded
    .replace(/\\/g, '/')
    .split('/')
    .some((segment) => segment === '.' || segment === '..');

  const endsInDshAsset = /(?:^|\/)dsh-[^/\\]+\.(?:js|css)$/i.test(
    decoded.replace(/\\/g, '/')
  );

  if (hasDotSegment && endsInDshAsset) return true;

  if (decodeFailed && looksLikeStaticAsset(original)) return true;

  return false;
}

const DSH_STATIC_ASSETS = Object.freeze({
  'dsh-styles-core.css': {
    file: 'dsh-styles-core.css',
    contentType: 'text/css; charset=utf-8',
  },
  'dsh-styles-panels.css': {
    file: 'dsh-styles-panels.css',
    contentType: 'text/css; charset=utf-8',
  },
  'dsh-core.js': {
    file: 'dsh-core.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-panels.js': {
    file: 'dsh-panels.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-panel-index.js': {
    file: 'dsh-panel-index.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-panel-shard-0.js': {
    file: 'dsh-panel-shard-0.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-panel-shard-1.js': {
    file: 'dsh-panel-shard-1.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-panel-shard-2.js': {
    file: 'dsh-panel-shard-2.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-panel-shard-3.js': {
    file: 'dsh-panel-shard-3.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-panel-shard-4.js': {
    file: 'dsh-panel-shard-4.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-panel-shard-5.js': {
    file: 'dsh-panel-shard-5.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-panel-shard-6.js': {
    file: 'dsh-panel-shard-6.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-panel-shard-7.js': {
    file: 'dsh-panel-shard-7.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-data-index.js': {
    file: 'dsh-data-index.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-data-shard-0.js': {
    file: 'dsh-data-shard-0.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-data-shard-1.js': {
    file: 'dsh-data-shard-1.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-data-shard-2.js': {
    file: 'dsh-data-shard-2.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-data-shard-3.js': {
    file: 'dsh-data-shard-3.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-data-shard-4.js': {
    file: 'dsh-data-shard-4.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-data-shard-5.js': {
    file: 'dsh-data-shard-5.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-data-shard-6.js': {
    file: 'dsh-data-shard-6.js',
    contentType: 'application/javascript; charset=utf-8',
  },
  'dsh-data-shard-7.js': {
    file: 'dsh-data-shard-7.js',
    contentType: 'application/javascript; charset=utf-8',
  },
})

// 只允许显式登记的外链资源。
// 新增外链时必须同时登记文件名、磁盘相对路径和 MIME。
const DSH_EXTERNAL_STATIC_ASSETS = Object.freeze({
  // 示例：
  // 'vendor-example.js': {
  //   file: 'vendor-example.js',
  //   contentType: 'application/javascript; charset=utf-8',
  // },
})

export { STUDIO_RULE_TOGGLES }

export function isPidAlive(pid) {
  const n = Number(pid)
  if (!Number.isInteger(n) || n <= 0) return null
  try {
    process.kill(n, 0)
    return true
  } catch (err) {
    if (err && err.code === 'ESRCH') return false
    return true // EPERM etc. means process exists
  }
}

function isProbeName(val) {
  const s = String(val || '').trim().toLowerCase()
  if (!s) return false
  const base = s.split(/[\\/]/).pop() || s
  return base === 'probe' || /^probe[-_.]/.test(base) || /[-_.]probe(?:[-_.0-9a-z]*)$/.test(base)
}

export function resolveCliRunDisplayStatus(run, { pidAliveFn = isPidAlive, now = Date.now() } = {}) {
  if (!run || typeof run !== 'object') return run
  const status = String(run.status || '')
  if (status !== 'running' && status !== 'queued') return run
  const pid = Number(run.pid)
  const hasPid = Number.isInteger(pid) && pid > 0
  const updatedMs = Date.parse(run.updatedAt || run.startedAt || '')
  const ageMs = Number.isFinite(updatedMs) ? now - updatedMs : null
  // Legacy entries without a pid, or entries untouched for >24h (pid may have
  // been reused by an unrelated process), are zombies, not live progress.
  const staleByAge = ageMs !== null && (ageMs > 24 * 60 * 60 * 1000 || (!hasPid && ageMs > 30 * 60 * 1000))
  if (staleByAge || (hasPid && pidAliveFn(pid) === false)) {
    return {
      ...run,
      status: 'interrupted',
      stale: true,
      originalStatus: status,
      stage: run.stage ? `${run.stage} · ${staleByAge ? '长时间无更新' : '进程已退出'}` : (staleByAge ? '长时间无更新' : '进程已退出'),
    }
  }
  return run
}

const PLUGIN_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const LEGACY_ROOT = join(PLUGIN_ROOT, '..')
const DEFAULT_UI_CANDIDATES = [join(PLUGIN_ROOT, 'ui'), join(LEGACY_ROOT, 'ui')]
const DEFAULT_ASSET_CANDIDATES = [
  join(PLUGIN_ROOT, 'assets', 'themes', 'nachoneko'),
  join(LEGACY_ROOT, 'assets', 'themes', 'nachoneko'),
]

export function resolveWebUiResources({ uiCandidates = DEFAULT_UI_CANDIDATES, assetCandidates = DEFAULT_ASSET_CANDIDATES } = {}) {
  const searchedPaths = []
  let uiDir = null
  for (const dir of uiCandidates) {
    searchedPaths.push(dir)
    if (existsSync(join(dir, 'production-dashboard.html')) && existsSync(join(dir, 'theme', 'theme-engine.js'))) {
      uiDir = dir
      break
    }
  }
  let assetsDir = null
  for (const dir of assetCandidates) {
    searchedPaths.push(dir)
    if (existsSync(join(dir, 'manifest.json'))) {
      assetsDir = dir
      break
    }
  }
  const missingResources = []
  if (!uiDir) missingResources.push('ui/production-dashboard.html', 'ui/theme/theme-engine.js')
  if (!assetsDir) missingResources.push('assets/themes/nachoneko/manifest.json')
  if (missingResources.length) {
    const code = !uiDir && !assetsDir ? 'ui-assets-missing' : (!uiDir ? 'ui-missing' : 'theme-assets-missing')
    return {
      ok: false,
      code,
      uiDir,
      assetsDir,
      missingResources,
      searchedPaths: searchedPaths.map(p => p.split('/').slice(-3).join('/')),
      error: `WebUI resources missing (${code}): ${missingResources.join(', ')}`,
      remediation: 'Deploy full plugin package with bundled ui/ and assets/ directories, or place ui/ and assets/ alongside plugin folder.',
    }
  }
  return {
    ok: true,
    code: 'ready',
    uiDir,
    dashboardPath: join(uiDir, 'production-dashboard.html'),
    themeDir: join(uiDir, 'theme'),
    assetsDir,
    missingResources: [],
    searchedPaths: [],
    error: null,
    remediation: null,
  }
}
const ALLOWED_NACHO_ASSETS = new Map([
  ['characters/hero-welcome.webp', 'image/webp'],
  ['characters/hero-welcome.jpg', 'image/jpeg'],
  ['characters/assistant-portrait.webp', 'image/webp'],
  ['characters/assistant-portrait.jpg', 'image/jpeg'],
  ['characters/assistant-sleepy.webp', 'image/webp'],
  ['characters/standee-idle.webp', 'image/webp'],
  ['characters/cozy-frame.webp', 'image/webp'],
  ['characters/cozy-frame.jpg', 'image/jpeg'],
  ['stickers/box-neko.webp', 'image/webp'],
  ['stickers/sticker-1000007482.webp', 'image/webp'],
  ['stickers/sticker-1000007481.webp', 'image/webp'],
  ['stickers/sticker-1000007480.webp', 'image/webp'],
  ['stickers/sticker-1000007475.webp', 'image/webp'],
  ['stickers/sticker-1000007474.webp', 'image/webp'],
  ['stickers/sticker-1000007479.webp', 'image/webp'],
  ['stickers/sticker-1000007478.webp', 'image/webp'],
  ['videos/nacho-hero-default.mp4', 'video/mp4'],
  ['videos/square-chibi-loop.mp4', 'video/mp4'],
  ['videos/lemon-girl-loop.mp4', 'video/mp4'],
  ['videos/fox-run-loop.mp4', 'video/mp4'],
  ['videos/purple-aura-loop.mp4', 'video/mp4'],
  ['videos/standee-loop.mp4', 'video/mp4'],
  ['videos/assistant-live.mp4', 'video/mp4'],
  ['decorations/empty-state-neko.svg', 'image/svg+xml; charset=utf-8'],
  ['icons/neko-paw.svg', 'image/svg+xml; charset=utf-8'],
  ['manifest.json', 'application/json; charset=utf-8'],
])

const ALLOWED_THEME_FILES = new Set([
  'theme-engine.js',
  'theme-presets.js',
  'theme-motion.js',
  'theme-accessibility.js',
  'theme-assets.js',
])

const LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1', 'localhost'])
const MAX_URL_LENGTH = 2048
const ACTIVE_SERVERS = new Map()

function sanitizeErrorMessage(error) {
  const raw = String(error?.message ?? error ?? 'internal error')
  return raw
    .replace(/(?:\/[^\s:'"]+)+/g, '[path]')
    .replace(/[A-Za-z]:\\(?:[^\s:'"]+\\)*/g, '[path]')
    .slice(0, 200)
}

const studioAtomstudyConfig = createModuleConfigStore('atomstudy', {})
const studioSvgMotionConfig = createModuleConfigStore('svg-motion', {})
const studioColabPanelConfig = createModuleConfigStore('colabPanel', {
  mcpCommand: '',
  mcpArgs: [],
  tunnelUrl: '',
  sessionName: '',
  codeServerPort: 8080,
  autoStart: false,
})

// GPT r19: module-config API helpers (fixed module allowlist).
// Module config API: fixed module allowlist.
const studioAeBackendConfig = createModuleConfigStore('ae-backend', {
  preferred: 'auto',
  baePath: '',
  renderTimeoutMs: 120000,
})

const STUDIO_MODULE_CONFIG_STORES = Object.freeze({
  atomstudy: studioAtomstudyConfig,
  'svg-motion': studioSvgMotionConfig,
  'ae-backend': studioAeBackendConfig,
  colabPanel: studioColabPanelConfig,
})

const STUDIO_MODULE_CONFIG_PATH = '/api/studio/modules/config'

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function getStudioModuleConfigStore(moduleName) {
  if (
    typeof moduleName !== 'string'
    || !Object.prototype.hasOwnProperty.call(STUDIO_MODULE_CONFIG_STORES, moduleName)
  ) {
    return null
  }
  return STUDIO_MODULE_CONFIG_STORES[moduleName]
}

async function readStudioModuleConfigBody(req, maxBytes = 262144) {
  const chunks = []
  let totalBytes = 0

  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    totalBytes += buffer.length

    if (totalBytes > maxBytes) {
      const err = new Error('request body too large')
      err.code = 'body-too-large'
      throw err
    }
    chunks.push(buffer)
  }

  let parsed
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    const err = new Error('invalid JSON body')
    err.code = 'invalid-json'
    throw err
  }

  if (!isPlainObject(parsed)) {
    const err = new Error('request body must be an object')
    err.code = 'invalid-body'
    throw err
  }

  return parsed
}

function listStudioSkills() {
  const modules = [
    {
      id: 'atomstudy',
      name: 'Atomstudy',
      description: '视频学习、任务管理、技能包与内容分析。',
      config: studioAtomstudyConfig.describe().value,
    },
    {
      id: 'svg-motion',
      name: 'SVG Motion',
      description: '视觉指导、分镜、动效规划与动画制作。',
      config: studioSvgMotionConfig.describe().value,
    },
  ]

  const skills = []

  for (const module of modules) {
    const config = module.config || {}

    skills.push({
      id: `${module.id}:skill`,
      name: `${module.name} Skill`,
      description: `${module.description}（技能能力）`,
      enabled: config.enableSkill !== false,
    })

    skills.push({
      id: `${module.id}:distill`,
      name: `${module.name} Distill`,
      description: `${module.description}（内容提炼能力）`,
      enabled: config.enableDistill !== false,
    })
  }

  for (const rule of listRuleToggles()) {
    skills.push({
      id: `rule:${rule.id}`,
      name: rule.label,
      description: rule.description,
      enabled: rule.enabled,
    })
  }

  return skills
}

function sendJsonBody(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    ...extraHeaders,
  })
  res.end(body)
}

function json(res, status, data, extraHeaders = {}) {
  sendJsonBody(res, status, JSON.stringify(data), extraHeaders)
}

function jsonText(res, status, serializedBody, extraHeaders = {}) {
  sendJsonBody(res, status, serializedBody, extraHeaders)
}


function panelCatalogEtag(staticFingerprint, capabilityRevision, savedValuesRevision) {
  const digest = createHash('sha256').update(String(staticFingerprint || '')).update('\0').update(String(capabilityRevision || '')).update('\0').update(String(savedValuesRevision || '')).digest('hex')
  return `"panel-catalog-${digest}"`
}
function panelCatalogIfNoneMatchMatches(header, etag) {
  if (!header || !etag) return false
  return String(header).split(',').map(v => v.trim()).some(v => v === '*' || v === etag || v === `W/${etag}`)
}
function sendPanelCatalogNotModified(res, etag) {
  res.writeHead(304, { etag, 'cache-control': 'private, no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' })
  res.end()
}

// r76 (GPT): panel-catalog five-segment timing, server log only.
function panelCatalogNowMs() {
  return Number(process.hrtime.bigint()) / 1e6
}

function logPanelCatalogTiming(res, timings, startedAt, status) {
  let logged = false

  const emit = outcome => {
    if (logged) return
    logged = true

    const totalMs = panelCatalogNowMs() - startedAt

    console.info(
      '[panel-catalog-timing] ' +
      JSON.stringify({
        status,
        outcome,
        static_ms: timings.static_ms ?? null,
        capability_ms: timings.capability_ms ?? null,
        saved_ms: timings.saved_ms ?? null,
        serialize_ms: timings.serialize_ms ?? null,
        write_finish_ms: timings.write_finish_ms ?? null,
        total_ms: Number(totalMs.toFixed(2)),
      })
    )
  }

  const writeStartedAt = panelCatalogNowMs()

  res.once('finish', () => {
    timings.write_finish_ms = Number(
      (panelCatalogNowMs() - writeStartedAt).toFixed(2)
    )
    emit('finish')
  })

  res.once('close', () => {
    if (!res.writableFinished) {
      timings.write_finish_ms = Number(
        (panelCatalogNowMs() - writeStartedAt).toFixed(2)
      )
      emit('closed')
    }
  })
}

function isAllowedHostHeader(hostHeader, boundHost) {
  if (!hostHeader || typeof hostHeader !== 'string') return false
  const hostOnly = hostHeader.replace(/^\[([^\]]+)\](:\d+)?$/, '$1').replace(/:\d+$/, '').toLowerCase()
  if (LOOPBACK_HOSTS.has(hostOnly)) return true
  return hostOnly === String(boundHost).toLowerCase()
}

function isAllowedOriginHeader(originHeader) {
  if (!originHeader) return true
  if (originHeader === 'null') return false // block opaque/sandboxed cross-origin CSRF
  try {
    const parsed = new URL(originHeader)
    return LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())
  } catch {
    return false
  }
}

function clampInt(raw, fallback, min, max) {
  const n = Number(raw)
  if (!Number.isFinite(n)) return fallback
  return clampValue(Math.trunc(n), min, max)
}

function buildInlinedThemeModuleScript(themeDir) {
  const order = ['theme-presets.js', 'theme-accessibility.js', 'theme-motion.js', 'theme-assets.js', 'theme-engine.js']
  const parts = order.map(name => {
    const src = readFileSync(join(themeDir, name), 'utf8')
    return src
      .split('\n')
      .filter(line => !/^import\s+.*from\s+['"]\.\//.test(line.trim()))
      .map(line => line.replace(/^export\s+(?=(?:const|let|var|function|class)\b)/, ''))
      .join('\n')
  })
  return parts.join('\n')
}

function loadDashboardHtml(resources, csrfToken = '') {
  let raw = readFileSync(resources.dashboardPath, 'utf8')
  const themeBundle = buildInlinedThemeModuleScript(resources.themeDir)
  raw = raw.replace(
    /import\s+\{\s*createThemeEngine\s*\}\s+from\s+'\/ui\/theme\/theme-engine\.js';\s*import\s+\{\s*renderStarfieldLayer,\s*createIdleSleepController,\s*triggerPawFeedback\s*\}\s+from\s+'\/ui\/theme\/theme-motion\.js';\s*import\s+\{\s*renderNachonekoSvg,\s*ASSISTANT_STATES\s*\}\s+from\s+'\/ui\/theme\/theme-assets\.js';/,
    () => themeBundle
  )
  const bridgeScript = `<script>
(function(){
  if (window.DSHDashboardBridge) return;
  const isHostProxy = location.pathname.indexOf('/api/dsh-creative-orchestrator/') !== -1;
  window.__DSH_ASSET_URL__ = (rel) => isHostProxy
    ? ('/api/dsh-creative-orchestrator/asset?file=' + encodeURIComponent(rel))
    : ('/assets/themes/nachoneko/' + rel);
  const apiUrl = (ep) => {
    if (ep.startsWith('/api/studio/update')) return isHostProxy ? '/api/dsh-creative-orchestrator/update' : '/api/studio/update';
    return isHostProxy
      ? ('/api/dsh-creative-orchestrator/studio-api?endpoint=' + encodeURIComponent(ep))
      : ep;
  };
  const csrfToken = ${JSON.stringify(csrfToken)};
  window.__DSH_CSRF_TOKEN__ = csrfToken;
  const req = async (ep, opts = {}) => {
    const headers = { ...(opts.headers || {}) };
    if (opts.method && opts.method !== 'GET' && opts.method !== 'HEAD') {
      headers['x-dsh-csrf-token'] = csrfToken;
    }
    const r = await fetch(apiUrl(ep), { cache: 'no-store', ...opts, headers });
    if (!r.ok) {
      let msg = 'HTTP ' + r.status;
      try { const j = await r.json(); if (j && j.error) msg = j.error; } catch {}
      throw new Error(msg);
    }
    return r.json();
  };
  window.DSHDashboardBridge = {
    req,
    post: (ep, body) => req(ep, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }),
    csrfToken,
    getProductionBoard: ({ limit = 100, status } = {}) => req('/api/studio/board?limit=' + encodeURIComponent(limit) + (status ? '&status=' + encodeURIComponent(status) : '')),
    listProjects: ({ limit = 100, status } = {}) => req('/api/studio/projects?limit=' + encodeURIComponent(limit) + (status ? '&status=' + encodeURIComponent(status) : '')),
    listRenderJobs: ({ limit = 100, projectId, status } = {}) => req('/api/studio/jobs?limit=' + encodeURIComponent(limit) + (projectId ? '&projectId=' + encodeURIComponent(projectId) : '') + (status ? '&status=' + encodeURIComponent(status) : '')),
    getTaskEvents: ({ id, after = 0, limit = 80 } = {}) => req('/api/studio/events?id=' + encodeURIComponent(id) + '&after=' + encodeURIComponent(after) + '&limit=' + encodeURIComponent(limit)),
    getPlugins: () => req('/api/studio/plugins'),
    getWorkflows: () => req('/api/studio/workflows'),
    getAudioProjects: () => req('/api/studio/audio'),
    getDiagnostics: () => req('/api/studio/diagnostics'),
    getDoctor: () => req('/api/studio/doctor'),
    getHarnessTasks: () => req('/api/studio/harness-tasks'),
    getHealth: () => req('/api/studio/health'),
    rerenderSegment: ({ engineMode = 'component', templateId = 'Hypercut2DStage', variant = '', title = 'I AM A STAR', subtitle = 'KINETIC EDITION', accent = '#38BDF8', entranceMode = 'auto', staggerMs = 140, stiffness = 320, damping = 20, glowIntensity = 55, parallaxDepth = 16, foregroundCard = true } = {}) => req('/api/studio/segment-rerender?engineMode=' + encodeURIComponent(engineMode) + '&templateId=' + encodeURIComponent(templateId) + '&variant=' + encodeURIComponent(variant || '') + '&title=' + encodeURIComponent(title) + '&subtitle=' + encodeURIComponent(subtitle) + '&accent=' + encodeURIComponent(accent) + '&entranceMode=' + encodeURIComponent(entranceMode || 'auto') + '&staggerMs=' + encodeURIComponent(String(staggerMs || 140)) + '&stiffness=' + encodeURIComponent(String(stiffness ?? 320)) + '&damping=' + encodeURIComponent(String(damping ?? 20)) + '&glowIntensity=' + encodeURIComponent(String(glowIntensity ?? 55)) + '&parallaxDepth=' + encodeURIComponent(String(parallaxDepth ?? 16)) + '&foregroundCard=' + encodeURIComponent(foregroundCard === false ? '0' : '1')),
  };
  window.dispatchEvent(new Event('dsh-dashboard-bridge-ready'));
})();
</script>`
  // 注入点必须取最后一处 </body>：页面自身 JS 字符串里可能含 '</body>' 字面量
  // （如 injectResponsiveFit 的 html.includes('</body>')），命中第一处会把桥接脚本
  // 插进 module 脚本内部，导致整段脚本语法错误、页面完全不可交互。
  const lastBody = raw.lastIndexOf('</body>')
  if (lastBody === -1) return raw + bridgeScript
  return raw.slice(0, lastBody) + `${bridgeScript}\n` + raw.slice(lastBody)
}

export async function startCreativeWebUiServer({
  host = '127.0.0.1',
  port = 0,
  allowNonLoopback = false,
  createDashboardBridge,
  updater = null,
  upstreamRegistry = null,
  store = null,
  config = null,
  dataRoot = null,
  uiCandidates = DEFAULT_UI_CANDIDATES,
  assetCandidates = DEFAULT_ASSET_CANDIDATES,
  aeBackendManager = null,
  panelExecution: injectedPanelExecution = null,
} = {}) {
  const resolvedDataRoot = dataRoot || store?.dataRoot || config?.dataRoot || join(homedir(), '.dsh', 'creative-orchestrator')
  const colabPanelBackend = createColabPanelBackend({
    configStore: studioColabPanelConfig,
  })
  // GPT r138: sync persisted ae-backend preference into shared manager.
  // Adaptation (Muse, labelled): try/catch so a config-lock failure cannot
  // prevent the WebUI server from starting; preference stays at manager default.
  if (aeBackendManager) {
    try {
      const persistedPreferred = studioAeBackendConfig.describe()?.value?.preferred
      if (typeof persistedPreferred === 'string' && ['auto', 'bae', 'ec'].includes(persistedPreferred)) {
        aeBackendManager.setPreferred(persistedPreferred)
      }
    } catch {}
  }
  const resources = resolveWebUiResources({ uiCandidates, assetCandidates })
  const getDiagnosticsPayload = async () => diagnoseEnvironment({
    mediaRoots: config?.mediaRoots || [],
    ffmpegPath: config?.ffmpegPath || 'ffmpeg',
    ffprobePath: config?.ffprobePath || 'ffprobe',
    chromiumPath: config?.chromiumPath || 'chromium',
  }).catch(() => ({ ok: false, error: 'diagnostics unavailable' }))
  const safeHost = typeof host === 'string' && host.trim() ? host.trim() : '127.0.0.1'
  if (!allowNonLoopback && !LOOPBACK_HOSTS.has(safeHost.toLowerCase())) {
    throw new Error(`Refusing non-loopback Web UI bind (${safeHost}) without explicit allowNonLoopback=true`)
  }
  const safePort = Number.isInteger(Number(port)) && Number(port) >= 0 && Number(port) <= 65535 ? Number(port) : 0
  const singletonKey = safePort > 0 ? `${safeHost}:${safePort}` : null
  if (singletonKey && ACTIVE_SERVERS.has(singletonKey)) {
    try { await ACTIVE_SERVERS.get(singletonKey).close() } catch {}
    ACTIVE_SERVERS.delete(singletonKey)
  }

  const bridge = typeof createDashboardBridge === 'function' ? createDashboardBridge() : null
  let cachedDiag = null
  let cachedDiagAt = 0

  const mediaRegistry = createMediaSourceRegistry()
  let panelAdapter = null
  const getPanelAdapter = () => {
    // GPT r138/r139: production path reuses injected panelExec (shared EC
    // job manager); lazy creation below is only for uninjected legacy calls.
    if (injectedPanelExecution) return injectedPanelExecution
    if (!panelAdapter) {
      const binaryPath = config?.effectcraftBinaryPath || process.env.EFFECTCRAFT_BIN
        || join(homedir(), 'workspace', 'tools', 'effectcraft', 'effectcraft-0.27.0-linux-x86_64', 'bin', 'effectcraft-cli')
      const jobHistory = createRenderJobHistory({ historyPath: join(resolvedDataRoot, 'render-job-history.json') })
      panelAdapter = createPanelExecutionAdapter({
        effectcraftJobs: createEffectCraftJobManager({ binaryPath, workDir: join(resolvedDataRoot, 'effectcraft-jobs'), history: jobHistory }),
        history: jobHistory,
        dataRoot: resolvedDataRoot,
      })
    }
    return panelAdapter
  }
  const frameReviewNotes = []
  loadStudioConfig(resolvedDataRoot, STUDIO_RULE_TOGGLES)
  const csrfToken = randomBytes(24).toString('hex')
  const MUTATING_PATHS = new Set([
    '/api/studio/rules',
    '/api/studio/config',
    '/api/studio/media-roots',
    '/api/studio/sources',
    '/api/studio/review-notes',
    '/api/studio/notify-webhook',
    '/api/studio/update',
    '/api/studio/cli-runs/prune',
    '/api/studio/cli-runs',
    '/api/studio/scaffold-stage',
    '/api/studio/produce-reel',
    '/api/studio/frame-review/export',
    '/api/studio/projects/delete',
    '/api/studio/projects/clear',
    '/api/studio/config-guide',
    '/api/studio/config-guide/test',
    '/api/studio/config-guide/import-rules',
    '/api/studio/thinking-flow/validate',
    '/api/studio/music-emotion',
    '/api/studio/render-jobs',
    '/api/studio/modules/config',
    '/api/studio/upstream/check',
    '/api/studio/upstream/update',
    '/api/studio/upstream/rollback',
    '/api/studio/upstream/config',
    '/api/studio/export-preflight',
  ])

  const server = createServer(async (req, res) => {
    try {
      const rawUrl = String(req.url || '/')
      if (rawUrl.length > MAX_URL_LENGTH) {
        json(res, 414, { ok: false, error: 'URI too long' })
        return
      }
      const reqMethod = req.method || 'GET'
      const reqPathOnly = rawUrl.split('?')[0]
      const isMutatingRoute = MUTATING_PATHS.has(reqPathOnly)
      if (reqPathOnly === '/api/studio/colab/status' && reqMethod === 'GET') {
        try {
          const status = await colabPanelBackend.getStatus()
          json(res, status.ok ? 200 : 503, status)
        } catch (error) {
          json(res, 503, {
            ok: false,
            state: 'mcp_error',
            reason: String(error?.code || 'colab_status_failed'),
            session: null,
            job: null,
            logs: '',
            tunnel: { stale: true, reason: 'status_request_failed' },
          })
        }
        return
      }

      if (reqPathOnly === '/api/studio/colab/launch-script' && reqMethod === 'GET') {
        try {
          json(res, 200, { ok: true, ...colabPanelBackend.getLaunchScript() })
        } catch (error) {
          json(res, 500, {
            ok: false,
            error: String(error?.code || 'launch_script_generation_failed'),
          })
        }
        return
      }
      if (!['GET', 'HEAD'].includes(reqMethod) && !(reqMethod === 'POST' && isMutatingRoute)) {
        json(res, 405, { ok: false, error: 'method not allowed' }, { allow: isMutatingRoute ? 'GET, HEAD, POST' : 'GET, HEAD' })
        return
      }
      if (reqMethod === 'POST') {
        const provided = String(req.headers['x-dsh-csrf-token'] || '')
        if (provided !== csrfToken) {
          json(res, 403, { ok: false, error: 'invalid or missing csrf token' })
          return
        }
      }
      if (!isAllowedHostHeader(req.headers.host, safeHost)) {
        json(res, 403, { ok: false, error: 'forbidden host header' })
        return
      }
      if (!isAllowedOriginHeader(req.headers.origin)) {
        json(res, 403, { ok: false, error: 'forbidden origin' })
        return
      }

      let url
      try {
        url = new URL(rawUrl, `http://${safeHost}`)
      } catch {
        json(res, 400, { ok: false, error: 'malformed URL' })
        return
      }
      const path = url.pathname

      // Adaptation (merge-time, GPT r14-1): URL parsing normalizes
      // '/%2e%2e/dsh-core.js' to '/dsh-core.js' before routing, so the
      // final-404 classification never sees it and the whitelist would
      // serve 200. Encoded static-like paths whose raw form differs
      // from the normalized pathname are rejected up front instead.
      if (reqPathOnly !== path && isStaticAssetLikePath(reqPathOnly)) {
        json(res, 404, { ok: false, error: 'static asset not found' })
        return
      }

      if (path === '/' || path === '/studio' || path === '/index.html') {
        if (!resources.ok) {
          res.writeHead(503, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
          if (req.method === 'HEAD') { res.end(); return }
          const escH = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
          res.end(`<!doctype html><html><body style="font-family:sans-serif;padding:24px;background:#0f172a;color:#f8fafc"><h1>503 Studio UI Unavailable</h1><p>${escH(resources.error)}</p><p>${escH(resources.remediation)}</p></body></html>`)
          return
        }
        const html = loadDashboardHtml(resources, csrfToken)
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
          'referrer-policy': 'no-referrer',
        })
        if (req.method === 'HEAD') { res.end(); return }
        res.end(html)
        return
      }

      if (path.startsWith('/assets/themes/nachoneko/')) {
        const rel = path.slice('/assets/themes/nachoneko/'.length)
        const mime = ALLOWED_NACHO_ASSETS.get(rel)
        if (!mime) {
          json(res, 404, { ok: false, error: 'theme asset not found' })
          return
        }
        if (!resources.ok || !resources.assetsDir) { json(res, 503, { ok: false, code: resources.code, error: resources.error, missingResources: resources.missingResources, remediation: resources.remediation }); return }
        let buf
        try {
          buf = readFileSync(join(resources.assetsDir, rel))
        } catch {
          json(res, 404, { ok: false, error: 'theme asset missing on disk' })
          return
        }
        const total = buf.length
        const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : ''
        const m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim())
        if (m && total > 0) {
          const start = m[1] === '' ? Math.max(0, total - Number(m[2] || 0)) : Number(m[1])
          const end = m[2] === '' || m[1] === '' ? total - 1 : Math.min(total - 1, Number(m[2]))
          if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= total) {
            res.writeHead(416, { 'content-range': `bytes */${total}` })
            res.end()
            return
          }
          const chunk = buf.subarray(start, end + 1)
          res.writeHead(206, {
            'content-type': mime,
            'content-length': String(chunk.length),
            'content-range': `bytes ${start}-${end}/${total}`,
            'accept-ranges': 'bytes',
            'cache-control': 'public, max-age=3600',
            'x-content-type-options': 'nosniff',
          })
          if (req.method === 'HEAD') { res.end(); return }
          res.end(chunk)
          return
        }
        res.writeHead(200, {
          'content-type': mime,
          'content-length': String(total),
          'accept-ranges': 'bytes',
          'cache-control': 'public, max-age=3600',
          'x-content-type-options': 'nosniff',
        })
        if (req.method === 'HEAD') { res.end(); return }
        res.end(buf)
        return
      }

      if (path.startsWith('/ui/theme/')) {
        const fileName = path.slice('/ui/theme/'.length)
        if (!ALLOWED_THEME_FILES.has(fileName)) {
          json(res, 404, { ok: false, error: 'theme module not found' })
          return
        }
        if (!resources.ok || !resources.themeDir) { json(res, 503, { ok: false, code: resources.code, error: resources.error, missingResources: resources.missingResources, remediation: resources.remediation }); return }
        const js = readFileSync(join(resources.themeDir, fileName), 'utf8')
        res.writeHead(200, {
          'content-type': 'application/javascript; charset=utf-8',
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
        })
        if (req.method === 'HEAD') { res.end(); return }
        res.end(js)
        return
      }

      if (
        Object.hasOwn(DSH_STATIC_ASSETS, path.slice(1)) ||
        path.startsWith('/ui/static/')
      ) {
        const isExternal = path.startsWith('/ui/static/')
        const rawName = isExternal
          ? path.slice('/ui/static/'.length)
          : path.slice(1)

        let fileName
        try {
          fileName = decodeURIComponent(rawName)
        } catch {
          json(res, 404, { ok: false, error: 'static asset not found' })
          return
        }

        // 只接受单个文件名，拒绝路径分隔符、点路径和二次编码残留。
        if (
          !fileName ||
          fileName === '.' ||
          fileName === '..' ||
          fileName.includes('..') ||
          /[\\/\0]/.test(fileName) ||
          /%2e|%2f|%5c/i.test(fileName)
        ) {
          json(res, 404, { ok: false, error: 'static asset not found' })
          return
        }

        const asset = isExternal
          ? DSH_EXTERNAL_STATIC_ASSETS[fileName]
          : DSH_STATIC_ASSETS[fileName]

        if (!asset) {
          json(res, 404, { ok: false, error: 'static asset not found' })
          return
        }

        const uiDir = resources.uiDir || join(PLUGIN_ROOT, 'ui')
        const assetPath = join(uiDir, asset.file)

        let body
        try {
          body = readFileSync(assetPath)
        } catch {
          json(res, 404, { ok: false, error: 'static asset not found' })
          return
        }

        const version = url.searchParams.get('v')
        const cacheControl = version && version.trim()
          ? 'public, max-age=31536000, immutable'
          : 'no-cache'

        res.writeHead(200, {
          'content-type': asset.contentType,
          'content-length': String(body.length),
          'cache-control': cacheControl,
          'x-content-type-options': 'nosniff',
        })

        if (reqMethod === 'HEAD') {
          res.end()
          return
        }

        res.end(body)
        return
      }

      // Unknown root-level DSH static assets must use the same 404 contract.
      if (
        (reqMethod === 'GET' || reqMethod === 'HEAD') &&
        /^\/dsh-[^/]+\.(?:js|css)$/i.test(path)
      ) {
        json(res, 404, {
          ok: false,
          error: 'static asset not found',
        })
        return
      }

      if (path === '/preset-showcase' || path === '/preset-showcase.html') {
        const candidates = [
          join(resources.uiDir || join(PLUGIN_ROOT, 'ui'), 'preset-showcase.html'),
          join(LEGACY_ROOT, 'ui', 'preset-showcase.html'),
        ]
        const foundPath = candidates.find(fp => existsSync(fp))
        if (!foundPath) {
          json(res, 404, { ok: false, error: 'preset-showcase.html not found' })
          return
        }
        const html = readFileSync(foundPath, 'utf8')
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
        res.end(html)
        return
      }

      if (path === '/api/presets-catalog') {
        const stylesPath = join(PLUGIN_ROOT, 'modules', 'svg-motion', 'presets', 'styles.json')
        const rhythmPath = join(PLUGIN_ROOT, 'modules', 'svg-motion', 'presets', 'rhythm.json')
        const stylesRaw = existsSync(stylesPath) ? JSON.parse(readFileSync(stylesPath, 'utf8')) : { styles: [] }
        const rhythmRaw = existsSync(rhythmPath) ? JSON.parse(readFileSync(rhythmPath, 'utf8')) : { presets: [], supportedFps: [24, 30, 60] }
        json(res, 200, {
          ok: true,
          version: stylesRaw.version || 1,
          styles: Array.isArray(stylesRaw.styles) ? stylesRaw.styles : [],
          rhythms: Array.isArray(rhythmRaw.presets) ? rhythmRaw.presets : [],
          supportedFps: Array.isArray(rhythmRaw.supportedFps) ? rhythmRaw.supportedFps : [24, 30, 60],
          transitions: SVG_MOTION_TRANSITIONS,
          aeSmoothTransitions: AE_SMOOTH_TRANSITIONS,
          aeSmoothTransitionIds: AE_SMOOTH_TRANSITION_IDS,
          aeSmoothHelpers: ['aeAnchorMatchCut', 'aeContourLineToMask', 'aeMosaicBlockShatter', 'aeFilmstripRollWithSprockets'],
          masterTemplates: MASTER_COMPONENT_TEMPLATES,
          gridShowcasePresets: GRID_SHOWCASE_PRESETS,
          darkThinkingUiPresets: DARK_THINKING_UI_PRESETS,
          behindSubjectHelper: { fn: 'buildBehindSubjectTextLayer', module: 'lib/caption-style-presets.js' },
          pipelineModes: ['guided', 'studio'],
          qualityProfiles: ['strict', 'production', 'previs', 'draft'],
        })
        return
      }

      // Export preflight API.
      // GET accepts query parameters; POST accepts a JSON object.
      // This endpoint always validates a transcode export spec.
      if (path === '/api/studio/export-preflight' && (reqMethod === 'GET' || reqMethod === 'POST')) {
        let input

        if (reqMethod === 'GET') {
          input = {}
          const profile = url.searchParams.get('profile')
          if (profile !== null) input.profile = profile

          for (const key of ['crf', 'maxWidth', 'maxHeight']) {
            const raw = url.searchParams.get(key)
            if (raw === null) continue

            if (!raw.trim()) {
              json(res, 400, {
                ok: false,
                error: `invalid-${key}`,
              })
              return
            }

            const value = Number(raw)
            if (!Number.isFinite(value)) {
              json(res, 400, {
                ok: false,
                error: `invalid-${key}`,
              })
              return
            }
            input[key] = value
          }
        } else {
          let body
          try {
            body = await readStudioModuleConfigBody(req)
          } catch (err) {
            if (err?.code === 'body-too-large') {
              json(res, 413, {
                ok: false,
                error: 'request-body-too-large',
              })
              return
            }

            json(res, 400, {
              ok: false,
              error: err?.code === 'invalid-json' ? 'invalid-json' : 'invalid-body',
            })
            return
          }

          // The endpoint is transcode-only. Never dispatch based on an
          // operation property supplied by the caller.
          input = {
            profile: body.profile,
            crf: body.crf,
            maxWidth: body.maxWidth,
            maxHeight: body.maxHeight,
          }
        }

        const preflight = preflightTranscodeExportSpec(input)
        const {
          valid,
          normalizedSpec,
          errors,
          warnings,
          encoderArgsPreview,
        } = preflight

        const spec = {
          ...normalizedSpec,
        }

        // Frontend compatibility aliases. Omit unavailable values rather
        // than serializing null, because the frontend distinguishes the two.
        if (typeof normalizedSpec.videoCodec === 'string') {
          spec.codec = normalizedSpec.videoCodec
        }

        const pixFmtIndex = encoderArgsPreview.indexOf('-pix_fmt')
        if (
          pixFmtIndex !== -1 &&
          typeof encoderArgsPreview[pixFmtIndex + 1] === 'string'
        ) {
          spec.pixFmt = encoderArgsPreview[pixFmtIndex + 1]
        }

        if (
          Number.isFinite(normalizedSpec.maxWidth) &&
          Number.isFinite(normalizedSpec.maxHeight)
        ) {
          spec.resolution = `${normalizedSpec.maxWidth}x${normalizedSpec.maxHeight}`
        }

        json(res, 200, {
          ok: valid,
          blocked: !valid,
          issues: [...errors, ...warnings],
          errors,
          warnings,
          encoderArgsPreview,
          spec,
        })
        return
      }

      // Known endpoint, unsupported method.
      if (path === '/api/studio/export-preflight') {
        res.setHeader('Allow', 'GET, HEAD, POST')
        json(res, 405, {
          ok: false,
          error: 'method-not-allowed',
        })
        return
      }

      // Upstream registry API.
      const upstreamRoute = path.startsWith('/api/studio/upstream/')
      if (upstreamRoute) {
        const upstreamMethods = {
          '/api/studio/upstream/status': 'GET',
          '/api/studio/upstream/check': 'POST',
          '/api/studio/upstream/update': 'POST',
          '/api/studio/upstream/rollback': 'POST',
          '/api/studio/upstream/config': 'POST',
        }
        const expectedMethod = upstreamMethods[path]

        if (!expectedMethod) {
          json(res, 404, { ok: false, error: 'not-found' })
          return
        }

        if (reqMethod !== expectedMethod) {
          json(res, 405, {
            ok: false,
            error: 'method-not-allowed',
          }, {
            allow: expectedMethod,
          })
          return
        }

        if (!upstreamRegistry) {
          json(res, 503, {
            ok: false,
            error: 'upstream-registry-unavailable',
          })
          return
        }

        try {
          if (path === '/api/studio/upstream/status') {
            const result = await upstreamRegistry.status()
            json(res, 200, result)
            return
          }

          let body
          try {
            body = await readStudioModuleConfigBody(req)
          } catch (err) {
            if (err?.code === 'body-too-large') {
              json(res, 413, {
                ok: false,
                error: 'request-body-too-large',
              })
              return
            }

            json(res, 400, {
              ok: false,
              error: err?.code === 'invalid-json' ? 'invalid-json' : 'invalid-body',
            })
            return
          }

          let result
          if (path === '/api/studio/upstream/check') {
            result = await upstreamRegistry.check(body)
          } else if (path === '/api/studio/upstream/update') {
            result = await upstreamRegistry.update(body)
          } else if (path === '/api/studio/upstream/rollback') {
            result = await upstreamRegistry.rollback(body)
          } else {
            result = await upstreamRegistry.configure(body)
          }

          const responseStatus = Number.isInteger(result?.status)
            ? result.status
            : 200
          const responseBody = result?.body !== undefined
            ? result.body
            : result

          json(res, responseStatus, responseBody)
          return
        } catch (err) {
          const status = err?.code === 'revision-conflict' ? 409 : 500
          console.error('[upstream-registry] request failed:', err)
          json(res, status, {
            ok: false,
            error: err?.code || 'upstream-registry-request-failed',
          })
          return
        }
      }


      // GPT r19: module-config API (GET describe / POST mutate, CSRF guard above).
      // GET /api/studio/modules/config?module=atomstudy|svg-motion
      if (path === STUDIO_MODULE_CONFIG_PATH && reqMethod === 'GET') {
        const moduleName = url.searchParams.get('module')
        const store = getStudioModuleConfigStore(moduleName)

        if (!store) {
          json(res, 404, {
            ok: false,
            error: 'unknown module',
          })
          return
        }

        try {
          const state = store.describe()
          if (moduleName === 'colabPanel') {
            const safeValue = { ...(state.value || {}) }
            const hasTunnelUrl = Boolean(safeValue.tunnelUrl)
            delete safeValue.tunnelUrl
            json(res, 200, {
              ok: true,
              ...state,
              value: {
                ...safeValue,
                tunnelUrlConfigured: hasTunnelUrl,
              },
            })
          } else {
            json(res, 200, {
              ok: true,
              ...state,
            })
          }
          return
        } catch (err) {
          console.error('[studio-module-config] GET failed:', err)
          json(res, 500, {
            ok: false,
            error: 'module-config-read-failed',
          })
          return
        }
      }

      // POST /api/studio/modules/config
      if (path === STUDIO_MODULE_CONFIG_PATH && reqMethod === 'POST') {
        let body

        try {
          body = await readStudioModuleConfigBody(req)
        } catch (err) {
          if (err?.code === 'body-too-large') {
            json(res, 413, {
              ok: false,
              error: 'request-body-too-large',
            })
            return
          }

          json(res, 400, {
            ok: false,
            error: err?.code === 'invalid-json' ? 'invalid-json' : 'invalid-body',
          })
          return
        }

        const { module: moduleName, patch, expectedRevision } = body
        const store = getStudioModuleConfigStore(moduleName)

        if (!store) {
          json(res, 404, {
            ok: false,
            error: 'unknown module',
          })
          return
        }

        if (!isPlainObject(patch)) {
          json(res, 400, {
            ok: false,
            error: 'patch-must-be-plain-object',
          })
          return
        }

        if (!Number.isInteger(expectedRevision) || expectedRevision < 0) {
          json(res, 400, {
            ok: false,
            error: 'invalid-expected-revision',
          })
          return
        }

        if (moduleName === 'colabPanel') {
          try {
            colabPanelBackend.validateConfigPatch(patch)
          } catch (err) {
            json(res, 400, {
              ok: false,
              error: err?.message || 'invalid-colab-panel-config',
            })
            return
          }
        }

        // GPT r138: validate ae-backend patch before persisting.
        if (moduleName === 'ae-backend') {
          if (patch?.preferred !== undefined && (typeof patch.preferred !== 'string' || !['auto', 'bae', 'ec'].includes(patch.preferred))) {
            json(res, 400, { ok: false, error: 'preferred must be auto, bae, or ec' })
            return
          }
          if (patch?.renderTimeoutMs !== undefined && (typeof patch.renderTimeoutMs !== 'number' || !Number.isFinite(patch.renderTimeoutMs) || patch.renderTimeoutMs <= 0)) {
            json(res, 400, { ok: false, error: 'renderTimeoutMs must be a positive number' })
            return
          }
        }

        try {
          const state = moduleName === 'colabPanel'
            ? await colabPanelBackend.saveConfig(patch, expectedRevision)
            : store.mutate(patch, expectedRevision)
          // GPT r138: persist first, then sync live shared manager.
          if (moduleName === 'ae-backend' && patch?.preferred !== undefined && ['auto', 'bae', 'ec'].includes(patch.preferred)) {
            aeBackendManager?.setPreferred(patch.preferred)
          }
          json(res, 200, {
            ok: true,
            ...state,
          })
          return
        } catch (err) {
          if (err?.code === 'revision-conflict') {
            json(res, 409, {
              ok: false,
              error: 'revision-conflict',
              expectedRevision: err.expectedRevision,
              actualRevision: err.actualRevision,
            })
            return
          }

          if (err?.code === 'lock-timeout') {
            res.setHeader('Retry-After', '1')
            json(res, 503, {
              ok: false,
              error: 'module-config-lock-timeout',
            })
            return
          }

          console.error('[studio-module-config] POST failed:', err)
          json(res, 500, {
            ok: false,
            error: 'module-config-write-failed',
          })
          return
        }
      }

      // Known endpoint, unsupported method.
      if (path === STUDIO_MODULE_CONFIG_PATH) {
        res.setHeader('Allow', 'GET, POST')
        json(res, 405, {
          ok: false,
          error: 'method-not-allowed',
        })
        return
      }

      if (path === '/api/studio/skills') {
        if (reqMethod !== 'GET') {
          json(res, 405, { ok: false, error: 'method not allowed' }, {
            allow: 'GET',
          })
          return
        }

        try {
          const skills = listStudioSkills()
          json(res, 200, { ok: true, skills })
        } catch (error) {
          json(res, 500, {
            ok: false,
            error: String(error?.message || error),
            skills: [],
          })
        }
        return
      }

      if (path === '/api/studio/doctor') {
        const diag = await getDiagnosticsPayload()
        json(res, 200, { ok: true, diagnostics: diag })
        return
      }
      if (path === '/api/studio/harness-tasks') {
        if (!bridge || typeof bridge.getProductionBoard !== 'function') {
          json(res, 200, { ok: true, available: false, source: null, tasks: null, message: 'Production task data source is unavailable.' })
          return
        }
        try {
          const board = await bridge.getProductionBoard({ limit: 100 })
          if (!board || !Array.isArray(board.tasks)) throw new TypeError('Production board returned an invalid task list.')
          json(res, 200, { ok: true, available: true, source: 'production-board', retrievedAt: Date.now(), counts: board.counts, tasks: board.tasks, page: board.page })
        } catch (error) {
          json(res, 200, { ok: false, available: false, source: 'production-board', tasks: null, message: String(error?.message || error) })
        }
        return
      }
      if (path === '/api/studio/health') {
        const addr = server.address()
        const boundPort = typeof addr === 'object' && addr ? addr.port : safePort
        json(res, 200, {
          ok: true,
          host: safeHost,
          port: boundPort,
          url: `http://${safeHost}:${boundPort}/`,
          uptimeSec: Math.round(process.uptime()),
          memoryRssMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
          nodeVersion: process.version,
        })
        return
      }

      if (path === '/api/studio/update') {
        try {
          if (reqMethod === 'POST') {
            let body = ''
            for await (const chunk of req) {
              body += chunk
              if (body.length > 65536) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
            }
            let parsed = {}
            try { parsed = body ? JSON.parse(body) : {} } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) { json(res, 400, { ok: false, error: 'request body must be a JSON object' }); return }
            const action = String(parsed.action || 'check')
            let result
            if (action === 'apply') result = await updater?.apply?.({ includeNotes: true, dryRun: parsed.dryRun === true, force: parsed.force === true, allowPrerelease: parsed.allowPrerelease === true, timeoutMs: parsed.timeoutMs })
            else if (action === 'rollback') result = await updater?.rollback?.({ backupDir: parsed.backupDir || undefined })
            else if (action === 'status') result = await updater?.status?.()
            else result = await updater?.check?.({ includeNotes: true, allowPrerelease: parsed.allowPrerelease === true, timeoutMs: parsed.timeoutMs })
            json(res, 200, result || { ok: false, error: 'updater unavailable' })
            return
          }
          const status = await updater?.status?.()
          json(res, 200, status || { ok: false, error: 'updater unavailable' })
        } catch (err) {
          json(res, 500, { ok: false, error: String(err?.message || err) })
        }
        return
      }


      // GPT r138: AE backend status (shared manager; panel routes unchanged).
      // Adaptation (Muse, labelled): uses this handler's path/reqMethod vars.
      if (path === '/api/studio/ae-backend/status' && reqMethod === 'GET') {
        if (!aeBackendManager) {
          json(res, 503, { ok: false, status: 'unavailable', error: 'AE backend manager is not configured' })
          return
        }
        const [health, capabilities, detection] = await Promise.all([
          aeBackendManager.health(),
          aeBackendManager.capabilities(),
          aeBackendManager.detect(),
        ])
        json(res, 200, {
          ok: health?.ok !== false,
          status: health?.status || 'unknown',
          preferred: aeBackendManager.getPreferred(),
          selectedBackend: aeBackendManager.getSelectedBackend(),
          health,
          capabilities,
          detection,
          failureReason: health?.failureReason || null,
        })
        return
      }
      if (path === '/api/studio/panel-catalog') {
        const startedAt = panelCatalogNowMs()
        const timings = {}
        let status = 200

        try {
          const uiDir = join(PLUGIN_ROOT, 'ui')
          const libDir = join(PLUGIN_ROOT, 'lib')

          const staticStartedAt = panelCatalogNowMs()

          const catalog = await getStaticPanelCatalog({
            uiDir,
            libDir,
            loadDashboardHtml: () => loadDashboardHtml(resources, ''),
            loadTemplates: () => loadAllPanelTemplates({ uiDir }),
            loadInventory: () => loadAllPanelTemplateInventory({ uiDir }),
          })

          timings.static_ms = Number(
            (panelCatalogNowMs() - staticStartedAt).toFixed(2)
          )

          const adapter = getPanelAdapter()

          const savedStartedAt = panelCatalogNowMs()
          const saved = adapter.formValues('all')
          if (saved.ok) attachPanelCatalogSavedValues(catalog, saved.panels || {})
          timings.saved_ms = Number((panelCatalogNowMs() - savedStartedAt).toFixed(2))

          const computePanelIds = catalog.panels.filter(panel => panel.candidateExecution === 'compute').map(panel => panel.panelId)
          const capabilityPreflightRevision = typeof adapter.getCapabilityRevision === 'function' ? adapter.getCapabilityRevision(computePanelIds) : null
          const etag = capabilityPreflightRevision ? panelCatalogEtag(catalog.staticFingerprint, capabilityPreflightRevision, catalog.savedValuesRevision) : null
          if (etag && panelCatalogIfNoneMatchMatches(req.headers?.['if-none-match'], etag)) {
            timings.capability_ms = 0; timings.serialize_ms = 0
            logPanelCatalogTiming(res, timings, startedAt, 304)
            sendPanelCatalogNotModified(res, etag)
            return
          }

          const capabilityStartedAt = panelCatalogNowMs()

          await resolvePanelCatalogCapabilities(catalog, adapter, {
            workerCount: 8,
            itemTimeoutMs: 1500,
            totalTimeoutMs: 20000,
          })

          const probeStartedAt = panelCatalogNowMs()
          const probeResults = new Map()
          const probeTargets = catalog.panels.filter((panel) => panel.candidateExecution === 'compute')
          let probeIndex = 0
          const probeWorker = async () => {
            while (probeIndex < probeTargets.length) {
              const panel = probeTargets[probeIndex++]
              if (typeof adapter.probePanel !== 'function') {
                probeResults.set(panel.panelId, { status: 'skipped', reason: 'adapter-probe-unavailable' })
                continue
              }
              try {
                const result = await adapter.probePanel(panel.panelId)
                probeResults.set(panel.panelId, {
                  status: result?.ok === true ? 'ok' : 'failed',
                  reason: result?.ok === true ? undefined : result?.error || result?.reason || 'probe-failed',
                })
              } catch (err) {
                probeResults.set(panel.panelId, { status: 'failed', reason: String(err?.message || err) })
              }
            }
          }
          await Promise.all(Array.from({ length: Math.min(8, probeTargets.length) }, () => probeWorker()))
          attachPanelProbeResults(catalog, probeResults)
          timings.probe_ms = Number((panelCatalogNowMs() - probeStartedAt).toFixed(2))

          // Final response must never expose an unresolved capability.
          const pending = catalog.panels.filter(
            panel => panel.capability?.status === 'pending',
          )

          if (pending.length) {
            throw new Error(
              `panel-catalog-unresolved-capabilities: ${pending.length}`,
            )
          }

          timings.capability_ms = Number(
            (panelCatalogNowMs() - capabilityStartedAt).toFixed(2)
          )

          const serializeStartedAt = panelCatalogNowMs()

          const body = serializePanelCatalogResponseBuffer(catalog)

          timings.serialize_ms = Number(
            (panelCatalogNowMs() - serializeStartedAt).toFixed(2)
          )

          logPanelCatalogTiming(
            res,
            timings,
            startedAt,
            status
          )

          jsonText(res, status, body, etag ? { etag, 'cache-control': 'private, no-cache' } : {})
        } catch (err) {
          status = 500

          logPanelCatalogTiming(
            res,
            timings,
            startedAt,
            status
          )

          json(res, status, {
            ok: false,
            error: String(err?.message || err),
          })
        }

        return
      }
      if (path === '/api/studio/render-jobs/capabilities') {
        json(res, 200, getPanelAdapter().capabilities())
        return
      }
      if (path === '/api/studio/render-jobs' || path.startsWith('/api/studio/render-jobs/')) {
        const adapter = getPanelAdapter()
        const jobId = path.startsWith('/api/studio/render-jobs/') ? decodeURIComponent(path.slice('/api/studio/render-jobs/'.length)) : null
        if (reqMethod === 'GET' && !jobId) {
          if (url.searchParams.get('history') === '1') {
            json(res, 200, adapter.history({ limit: Number(url.searchParams.get('limit')) || 100, state: url.searchParams.get('state') || undefined, panelId: url.searchParams.get('panelId') || undefined, backend: url.searchParams.get('backend') || undefined, category: url.searchParams.get('category') || undefined, operation: url.searchParams.get('operation') || undefined, query: (url.searchParams.get('q') || url.searchParams.get('query') || '').slice(0, 200) || undefined }))
            return
          }
          if (url.searchParams.get('backups') === '1') {
            json(res, 200, adapter.historyBackups()); return
          }
          json(res, 200, adapter.list()); return
        }
        if (reqMethod === 'GET' && jobId && jobId.startsWith('backup/') && jobId.endsWith('/download')) {
          const backupFileName = jobId.slice('backup/'.length, -'/download'.length)
          const file = adapter.historyBackupFile(backupFileName)
          if (!file.ok) { json(res, 404, file); return }
          res.writeHead(200, { 'content-type': file.contentType, 'content-length': file.bytes, 'content-disposition': `attachment; filename="${file.backupFileName.replace(/"/g, '')}"` })
          createReadStream(file.path).pipe(res)
          return
        }
        if (reqMethod === 'GET' && jobId && (jobId.endsWith('/download') || jobId.endsWith('/open'))) {
          const inline = jobId.endsWith('/open')
          const realJobId = jobId.slice(0, jobId.lastIndexOf('/'))
          const file = adapter.resultFile(realJobId,
            { allowDirtyTopology: url.searchParams.get('allowDirtyTopology') === '1' })
          if (!file.ok) { json(res, file.code === 'result_distribution_denied' ? 403 : 404, file); return }
          res.writeHead(200, { 'content-type': file.contentType, 'content-length': file.bytes, 'content-disposition': `${inline ? 'inline' : 'attachment'}; filename="${file.fileName.replace(/"/g, '')}"` })
          createReadStream(file.path).pipe(res)
          return
        }
        if (reqMethod === 'GET' && jobId) {
          const st = adapter.status(jobId)
          json(res, st.ok ? 200 : 404, st.ok ? { ...st, result: adapter.result(jobId) } : st)
          return
        }
        if (reqMethod === 'POST' && !jobId) {
          let body = ''
          for await (const chunk of req) { body += chunk; if (body.length > 2000000) { json(res, 413, { ok: false, error: 'payload too large' }); return } }
          let parsed = {}
          try { parsed = body ? JSON.parse(body) : {} } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
          if (parsed.action === 'rerun') { const r = await adapter.rerun(String(parsed.jobId || '')); json(res, r.ok ? 202 : 404, r); return }
          if (parsed.action === 'delete-history') { const r = adapter.deleteHistory(String(parsed.jobId || '')); json(res, r.ok ? 200 : 404, r); return }
          if (parsed.action === 'clear-history') { const r = adapter.clearHistory({ state: parsed.state || undefined, backend: parsed.backend || undefined, panelId: parsed.panelId || undefined, query: typeof parsed.query === 'string' ? parsed.query.slice(0, 200) : undefined }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-detail') { const r = adapter.historyDetail(String(parsed.jobId || '')); json(res, r.ok ? 200 : 404, r); return }
          if (parsed.action === 'delete-history-many') { const r = adapter.deleteHistoryMany(Array.isArray(parsed.jobIds) ? parsed.jobIds.slice(0, 500).map(String) : []); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-export') { const r = adapter.historyExport({ jobIds: Array.isArray(parsed.jobIds) ? parsed.jobIds.slice(0, 500).map(String) : undefined, state: parsed.state || undefined, panelId: parsed.panelId || undefined, backend: parsed.backend || undefined, category: parsed.category || undefined, operation: parsed.operation || undefined, query: typeof parsed.query === 'string' ? parsed.query.slice(0, 200) : undefined }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-import-preview') { const r = adapter.historyImportPreview(parsed.payload, { reviveDeleted: Boolean(parsed.reviveDeleted) }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-import') { const r = adapter.historyImport(parsed.payload, { reviveDeleted: Boolean(parsed.reviveDeleted), backup: parsed.backup !== false }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-preview') { const r = adapter.historyBackupPreview(String(parsed.backupFileName || ''), { mode: parsed.mode, reviveDeleted: parsed.reviveDeleted !== false }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-now') { const r = adapter.historyBackupNow(); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-delete-backup') { const r = adapter.historyDeleteBackup(String(parsed.backupFileName || '')); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-retention') { const r = adapter.historyBackupRetention({ maxCount: parsed.maxCount, maxAgeDays: parsed.maxAgeDays, maxTotalBytes: parsed.maxTotalBytes, quarantineMaxAgeDays: parsed.quarantineMaxAgeDays, quotaAlertWarnPercent: parsed.quotaAlertWarnPercent, quotaAlertCriticalPercent: parsed.quotaAlertCriticalPercent, quotaAlertHistoryMaxEntries: parsed.quotaAlertHistoryMaxEntries, quotaAlertReadReceiptMaxEntries: parsed.quotaAlertReadReceiptMaxEntries, quotaAlertRollingLoudThreshold: parsed.quotaAlertRollingLoudThreshold, quotaAlertRollingLoudConsecutive: parsed.quotaAlertRollingLoudConsecutive, quotaAlertRollingWindows: parsed.quotaAlertRollingWindows, quotaAlertRollingWindowMs: parsed.quotaAlertRollingWindowMs, quotaAlertRollingLoudThresholdNarrow: parsed.quotaAlertRollingLoudThresholdNarrow, quotaAlertRollingLoudThresholdWide: parsed.quotaAlertRollingLoudThresholdWide, quotaAlertRollingNarrowWindowMaxMs: parsed.quotaAlertRollingNarrowWindowMaxMs }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-retention-preview') { const r = adapter.historyBackupRetentionPreview({ maxCount: parsed.maxCount, maxAgeDays: parsed.maxAgeDays, maxTotalBytes: parsed.maxTotalBytes, quarantineMaxAgeDays: parsed.quarantineMaxAgeDays, quotaAlertWarnPercent: parsed.quotaAlertWarnPercent, quotaAlertCriticalPercent: parsed.quotaAlertCriticalPercent, quotaAlertHistoryMaxEntries: parsed.quotaAlertHistoryMaxEntries, quotaAlertReadReceiptMaxEntries: parsed.quotaAlertReadReceiptMaxEntries, quotaAlertRollingLoudThreshold: parsed.quotaAlertRollingLoudThreshold, quotaAlertRollingLoudConsecutive: parsed.quotaAlertRollingLoudConsecutive, quotaAlertRollingWindows: parsed.quotaAlertRollingWindows, quotaAlertRollingWindowMs: parsed.quotaAlertRollingWindowMs, quotaAlertRollingLoudThresholdNarrow: parsed.quotaAlertRollingLoudThresholdNarrow, quotaAlertRollingLoudThresholdWide: parsed.quotaAlertRollingLoudThresholdWide, quotaAlertRollingNarrowWindowMaxMs: parsed.quotaAlertRollingNarrowWindowMaxMs }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-usage') { const r = adapter.historyBackupUsage(); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-cleanup-corrupt-backups') { const r = adapter.historyCleanupCorruptBackups(parsed.mode); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-quarantine-corrupt-backups') { const r = adapter.historyQuarantineCorruptBackups(); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-quarantine-cleanup-preview') { const r = adapter.historyQuarantineCleanupPreview({ maxAgeDays: parsed.maxAgeDays }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-cleanup-expired-quarantined') { const r = adapter.historyCleanupExpiredQuarantined({ maxAgeDays: parsed.maxAgeDays }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-usage-trend') { const r = adapter.historyBackupUsageTrend({ days: parsed.days }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-quota-view') { const r = adapter.historyBackupQuotaView({ days: parsed.days, warnPercent: parsed.warnPercent, criticalPercent: parsed.criticalPercent }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-quota-alert-history') { const r = adapter.historyBackupQuotaAlertHistory({ limit: parsed.limit, levels: parsed.levels, reasons: parsed.reasons, transitions: parsed.transitions, directions: parsed.directions, from: parsed.from, to: parsed.to }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-quota-alert-history-export') { const r = adapter.historyBackupQuotaAlertHistoryExport({ format: parsed.format, levels: parsed.levels, reasons: parsed.reasons, transitions: parsed.transitions, directions: parsed.directions, from: parsed.from, to: parsed.to }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-quota-alert-read-receipts') { const r = adapter.historyBackupQuotaAlertReadReceipts({ limit: parsed.limit, clearedClasses: parsed.clearedClasses, highestClearedLevels: parsed.highestClearedLevels, remainingLevels: parsed.remainingLevels, from: parsed.from, to: parsed.to, compareWindowMs: parsed.compareWindowMs, rollingWindows: parsed.rollingWindows, rollingLoudThreshold: parsed.rollingLoudThreshold, rollingLoudConsecutive: parsed.rollingLoudConsecutive, rollingLoudThresholdNarrow: parsed.rollingLoudThresholdNarrow, rollingLoudThresholdWide: parsed.rollingLoudThresholdWide, rollingNarrowWindowMaxMs: parsed.rollingNarrowWindowMaxMs }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-quota-alert-read-receipt-export') { const r = adapter.historyBackupQuotaAlertReadReceiptExport({ format: parsed.format, from: parsed.from, to: parsed.to, clearedClasses: parsed.clearedClasses, highestClearedLevels: parsed.highestClearedLevels, remainingLevels: parsed.remainingLevels, compareWindowMs: parsed.compareWindowMs, rollingWindows: parsed.rollingWindows, rollingLoudThreshold: parsed.rollingLoudThreshold, rollingLoudConsecutive: parsed.rollingLoudConsecutive, rollingLoudThresholdNarrow: parsed.rollingLoudThresholdNarrow, rollingLoudThresholdWide: parsed.rollingLoudThresholdWide, rollingNarrowWindowMaxMs: parsed.rollingNarrowWindowMaxMs }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-job-topology-audit') { const r = adapter.historyJobTopologyAudit({ jobId: parsed.jobId, maxFiles: parsed.maxFiles, maxDepth: parsed.maxDepth, scanArtifactDir: parsed.scanArtifactDir }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-quota-alert-read-receipt-cleanup-preview') { const r = adapter.historyQuotaAlertReadReceiptCleanupPreview({ maxEntries: parsed.maxEntries }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-cleanup-quota-alert-read-receipts') { const r = adapter.historyCleanupQuotaAlertReadReceipts({ maxEntries: parsed.maxEntries }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-mark-quota-alert-history-read') { const r = adapter.historyMarkQuotaAlertHistoryRead({ throughAt: parsed.throughAt }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-quota-alert-history-cleanup-preview') { const r = adapter.historyQuotaAlertHistoryCleanupPreview({ maxEntries: parsed.maxEntries }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-cleanup-quota-alert-history') { const r = adapter.historyCleanupQuotaAlertHistory({ maxEntries: parsed.maxEntries }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-backup-usage-trend-export') { const r = adapter.historyBackupUsageTrendExport({ format: parsed.format, days: parsed.days, granularity: parsed.granularity }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-delete-quarantined-backup') { const r = adapter.historyDeleteQuarantinedBackup(String(parsed.backupFileName || '')); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-restore-backup') { const r = adapter.historyRestoreBackup(String(parsed.backupFileName || ''), { mode: parsed.mode, reviveDeleted: parsed.reviveDeleted !== false, backup: parsed.backup !== false }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'delete-history-filtered') { const r = adapter.deleteHistoryFiltered({ state: parsed.state || undefined, panelId: parsed.panelId || undefined, backend: parsed.backend || undefined, category: parsed.category || undefined, operation: parsed.operation || undefined, query: typeof parsed.query === 'string' ? parsed.query.slice(0, 200) : undefined }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'cancel') { const r = adapter.cancel(String(parsed.jobId || '')); json(res, r.ok ? 200 : 404, r); return }
          if (parsed.action === 'preview') { const r = adapter.preview({ panelId: parsed.panelId, backend: parsed.backend, parameters: parsed.parameters || {} }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'form') { const r = adapter.form(parsed.panelId, parsed.parameters || []); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'thumbnail') { const r = adapter.thumbnail(String(parsed.jobId || ''), { allowDirtyTopology: parsed.allowDirtyTopology === true }); json(res, r.ok ? 200 : r.code === 'result_distribution_denied' ? 403 : 404, r); return }
          if (parsed.action === 'history-thumbnail-batch-preview') { const r = adapter.historyThumbnailBatchPreview({ jobIds: parsed.jobIds, limit: parsed.limit, includeDataUri: parsed.includeDataUri === true, allowDirtyTopology: parsed.allowDirtyTopology === true }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-thumbnail-cache-stats') { const r = adapter.historyThumbnailCacheStats(); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'topology-differential-summary') { const r = adapter.topologyDifferentialSummary(parsed.parties || {}); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'history-thumbnail-cache-clear') { const r = adapter.historyThumbnailCacheClear({ jobIds: parsed.jobIds }); json(res, r.ok ? 200 : 400, r); return }
          if (parsed.action === 'form-values') { const r = adapter.formValues(parsed.op || 'get', parsed.panelId, parsed.values || {}); json(res, r.ok ? 200 : 400, r); return }
          const r = await adapter.submitAsync({ panelId: parsed.panelId, operation: parsed.operation, backend: parsed.backend, parameters: parsed.parameters || {}, output: parsed.output || {} })
          json(res, r.ok ? 202 : r.error === 'compute-queue-full' ? 503 : r.timeout ? 504 : 400, r)
          return
        }
        json(res, 405, { ok: false, error: 'method not allowed' }, { allow: 'GET, POST' })
        return
      }
      if (path === '/api/studio/plugins') {
        json(res, 200, listRegisteredPlugins())
        return
      }

      if (path === '/api/studio/workflows') {
        json(res, 200, {
          ok: true,
          workflows: VIDEO_WORKFLOW_PRESETS.map(w => ({ id: w.id, name: w.name, category: w.category, style: w.style, animation: w.animation, stepCount: w.steps.length, description: w.description })),
          toolbox: VIDEO_TOOLBOX_CATALOG,
        })
        return
      }

      if (path === '/api/studio/diagnostics') {
        const now = Date.now()
        if (!cachedDiag || now - cachedDiagAt > 30000) {
          cachedDiag = await getDiagnosticsPayload()
          cachedDiagAt = now
        }
        json(res, 200, cachedDiag)
        return
      }

      if (path === '/api/studio/audio') {
        // v78: audio projects store their label in `name`, not `title`; surface
        // store errors instead of silently returning an empty list.
        if (!store) { json(res, 200, { ok: false, storeAvailable: false, projects: [], error: 'audio store unavailable in this host mode' }); return }
        try {
          const rows = await store.listRecords('audio-projects')
          const projects = rows.map(summarizeAudioProject)
            .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
            .slice(0, 50)
          json(res, 200, { ok: true, storeAvailable: true, projects })
        } catch (err) {
          json(res, 200, { ok: false, storeAvailable: true, projects: [], error: sanitizeErrorMessage(err) })
        }
        return
      }

      if (!bridge) {
        json(res, 503, { ok: false, error: 'dashboard bridge unavailable' })
        return
      }

      if (path === '/api/studio/board') {
        const data = await bridge.getProductionBoard({
          limit: clampInt(url.searchParams.get('limit'), 100, 1, 100),
          status: url.searchParams.get('status')?.slice(0, 32) || undefined,
        })
        json(res, 200, data)
        return
      }

      if (path === '/api/studio/projects') {
        const data = await bridge.listProjects({
          limit: clampInt(url.searchParams.get('limit'), 100, 1, 100),
          status: url.searchParams.get('status')?.slice(0, 32) || undefined,
        })
        json(res, 200, data)
        return
      }

      if (path === '/api/studio/jobs') {
        const data = await bridge.listRenderJobs({
          limit: clampInt(url.searchParams.get('limit'), 100, 1, 100),
          projectId: url.searchParams.get('projectId')?.slice(0, 80) || undefined,
          status: url.searchParams.get('status')?.slice(0, 32) || undefined,
        })
        json(res, 200, data)
        return
      }

      if (path === '/api/studio/segment-rerender') {
        const segmentId = String(url.searchParams.get('segmentId') || 'seg_0').slice(0, 32)
        const style = String(url.searchParams.get('style') || 'apple-obsidian').slice(0, 48)
        const springPreset = String(url.searchParams.get('springPreset') || 'appleKeynote').slice(0, 48)
        const title = String(url.searchParams.get('title') || 'WORLD.EXECUTE(ME)').slice(0, 120)
        const subtitle = String(url.searchParams.get('subtitle') || 'Segment Look-Dev Preview').slice(0, 160)
        const rawEngineMode = String(url.searchParams.get('engineMode') || 'apple-multiplane').slice(0, 48)
        const ALLOWED_ENGINE_MODES = new Set(['component', 'hybrid-3d', 'glsl-blackhole', 'os-tunnel', 'split-grid', 'sequence', 'apple-multiplane'])
        const engineMode = ALLOWED_ENGINE_MODES.has(rawEngineMode) ? rawEngineMode : 'apple-multiplane'
        const rawTemplateId = String(url.searchParams.get('templateId') || 'Hypercut2DStage').slice(0, 48)
        const ALLOWED_TEMPLATE_IDS = new Set(['Hypercut2DStage', 'Staggered3DStage', 'EditorialCardStage', 'ChatDramaStage'])
        const templateId = ALLOWED_TEMPLATE_IDS.has(rawTemplateId) ? rawTemplateId : 'Hypercut2DStage'
        const variant = String(url.searchParams.get('variant') || '').slice(0, 48) || null
        const accent = String(url.searchParams.get('accent') || '#38BDF8').slice(0, 24)
        const entranceMode = String(url.searchParams.get('entranceMode') || 'auto').slice(0, 24)
        const staggerMs = Math.max(40, Math.min(500, Number(url.searchParams.get('staggerMs')) || 140))
        const stiffness = Math.max(80, Math.min(600, Number(url.searchParams.get('stiffness')) || 320))
        const damping = Math.max(8, Math.min(50, Number(url.searchParams.get('damping')) || 20))
        const glowIntensity = Math.max(0, Math.min(100, Number.isFinite(Number(url.searchParams.get('glowIntensity'))) ? Number(url.searchParams.get('glowIntensity')) : 55))
        const parallaxDepth = Math.max(0, Math.min(40, Number.isFinite(Number(url.searchParams.get('parallaxDepth'))) ? Number(url.searchParams.get('parallaxDepth')) : 16))
        const foregroundCard = url.searchParams.get('foregroundCard') !== '0'
        const safeAccent = /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : '#38BDF8'
        const lookdev = {
          stiffness,
          damping,
          glowIntensity,
          parallaxDepth,
          foregroundCard,
          accent: safeAccent,
          dampingRatio: Number((damping / (2 * Math.sqrt(Math.max(1, stiffness)))).toFixed(2)),
        }
        try {
          const gate = await authorizeWebuiRoute(path, { dir: join(resolvedDataRoot, 'thinking') }, async () => {
          const spec = buildGraphicDesignSpec({ topic: title, style, springPreset, durationSec: 4, calloutCount: 2 })
          let htmlPreview
          if (engineMode === 'component') htmlPreview = buildComponentSceneHtml({ templateId, variant, props: { title, subtitle, accent: safeAccent, entranceMode, staggerMs }, width: 960, height: 540, durationSec: 4 })
          else if (engineMode === 'hybrid-3d') htmlPreview = composeHybrid3dPopoutHtml({ width: 960, height: 540, fps: 30, durationSec: 4, title, subtitle, style, springPreset })
          else if (engineMode === 'glsl-blackhole') htmlPreview = buildGlslShaderHtml({ preset: 'black-hole-accretion', width: 960, height: 540, durationSec: 4, title, subtitle })
          else if (engineMode === 'os-tunnel') htmlPreview = buildOsWindowTunnelHtml({ width: 960, height: 540, durationSec: 4, title })
          else if (engineMode === 'split-grid') htmlPreview = buildSplitGridHtml({ width: 960, height: 540, durationSec: 4 })
          else if (engineMode === 'sequence') htmlPreview = buildSequenceTimelineHtml({ width: 960, height: 540, expressionMode: entranceMode === 'fast-cut' ? '2d-hypercut' : (entranceMode === 'staggered-3d' ? '3d-staggered' : 'auto'), staggerStepSec: staggerMs / 1000 })
          else htmlPreview = composeAppleMotionHtml({ width: 960, height: 540, fps: 30, durationSec: 4, title, subtitle, style, springPreset })
          const audit = auditHtmlSceneLayout({ html: htmlPreview, width: 960, height: 540, durationSec: 4, fgHex: spec.palette.ink, bgHex: spec.palette.bg })
          return { audit, htmlPreview }
          })
          if (!gate.ok) { json(res, 403, { ok: false, error: 'render denied', code: gate.code }); return }
          const { audit, htmlPreview } = gate.result
          json(res, 200, { ok: true, segmentId, engineMode, templateId, style, springPreset, title, subtitle, lookdev, audit, htmlPreview })
        } catch (err) {
          json(res, 500, { ok: false, error: 'segment_rerender_failed', message: String(err?.message || err).slice(0, 240) })
        }
        return
      }

      if (path === '/review') {
        const htmlPage = renderFrameReviewPageHtml({
          videoUrl: url.searchParams.get('video') || '',
          videoLabel: url.searchParams.get('label') || 'DSH 审片标注台',
        })
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
          'referrer-policy': 'no-referrer',
        })
        res.end(htmlPage)
        return
      }

      if (path === '/api/studio/frame-review/export') {
        if (reqMethod !== 'POST') { json(res, 405, { ok: false, error: 'frame-review export requires POST' }, { allow: 'POST' }); return }
        let rawBody = ''
        for await (const chunk of req) {
          rawBody += chunk
          if (rawBody.length > 512 * 1024) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
        }
        let payload = {}
        try { payload = rawBody ? JSON.parse(rawBody) : {} } catch { json(res, 400, { ok: false, error: 'invalid JSON body' }); return }
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) { json(res, 400, { ok: false, error: 'request body must be a JSON object' }); return }
        if (payload.annotations !== undefined && !Array.isArray(payload.annotations)) { json(res, 400, { ok: false, error: 'annotations must be an array' }); return }
        const videoLabel = typeof payload.videoLabel === 'string' && payload.videoLabel.trim() ? payload.videoLabel.trim().slice(0, 200) : '未命名成片'
        const built = buildStructuredReviewPrompt(payload.annotations || [], { videoLabel })
        json(res, 200, built)
        return
      }

      if (path === '/api/studio/renders') {
        const rendersDir = join(resolvedDataRoot, 'renders')
        const manifestsDir = join(resolvedDataRoot, 'render-manifests')
        const byName = new Map()
        try {
          const mfiles = await readdir(manifestsDir).catch(() => [])
          for (const mf of mfiles) {
            if (!mf.endsWith('.json')) continue
            try {
              const rawM = await readFile(join(manifestsDir, mf), 'utf8')
              const m = JSON.parse(rawM)
              const name = mf.slice(0, -5)
              const segs = Array.isArray(m.segments) ? m.segments : []
              const completed = segs.filter(s => s.status === 'completed').length
              const running = segs.some(s => s.status === 'running')
              const failed = segs.some(s => s.status === 'failed')
              const totalSegs = segs.length
              const percent = totalSegs ? Math.round((completed / totalSegs) * 100) : 0
              const status = failed ? 'failed' : (totalSegs > 0 && completed === totalSegs ? 'completed' : (running || completed > 0 ? 'running' : 'queued'))
              byName.set(name, {
                outputName: name,
                rendererId: m.rendererId || 'chromium-webgl',
                fps: m.fps || 30,
                durationSec: m.durationSec || 0,
                totalFrames: m.totalFrames || 0,
                totalSegments: totalSegs,
                completedSegments: completed,
                percent,
                status,
                segmentCount: completed,
                files: [],
              })
            } catch {}
          }
        } catch {}
        try {
          const dirs = await readdir(rendersDir, { withFileTypes: true })
          for (const d of dirs) {
            if (!d.isDirectory()) continue
            const files = await readdir(join(rendersDir, d.name)).catch(() => [])
            const mp4s = files.filter(f => f.endsWith('.mp4'))
            const prev = byName.get(d.name) || { outputName: d.name, rendererId: 'chromium-webgl', status: mp4s.length ? 'completed' : 'running', percent: mp4s.length ? 100 : 0, totalSegments: mp4s.length, completedSegments: mp4s.length }
            byName.set(d.name, { ...prev, segmentCount: Math.max(prev.segmentCount || 0, mp4s.length), files: mp4s.slice(0, 12) })
          }
        } catch {}
        const items = [...byName.values()]
        let cliRuns = []
        let rawCliRunCount = 0
        try {
          const rawCli = await readFile(join(resolvedDataRoot, 'cli-runs.json'), 'utf8')
          const parsed = JSON.parse(rawCli)
          if (Array.isArray(parsed)) {
            rawCliRunCount = parsed.length
            const dedupMap = new Map()
            for (const rawRun of parsed) {
              if (!rawRun || typeof rawRun !== 'object') continue
              const r = resolveCliRunDisplayStatus(rawRun)
              const key = `${r.command || 'cli'}|${r.topic || ''}|${r.outPath || ''}|${r.status || ''}|${r.stage || ''}|${r.percent ?? ''}`
              if (dedupMap.has(key)) {
                const prev = dedupMap.get(key)
                prev.repeatCount += 1
              } else {
                dedupMap.set(key, { ...r, repeatCount: Math.max(1, Number(r.repeatCount) || 1) })
              }
            }
            cliRuns = [...dedupMap.values()].slice(0, 20)
          }
        } catch {}
        json(res, 200, { ok: true, count: items.length, renders: items, cliRuns, rawCliRunCount })
        return
      }

      if (path === '/api/studio/inspect-frame') {
        const t = Number(url.searchParams.get('t') || 0)
        const easing = String(url.searchParams.get('easing') || 'outExpo')
        const tl = createTimeline().stagger(0.14, [
          { id: 'bg-grid', durationSec: 0.6, from: -400, to: 0, easing },
          { id: 'mid-card', durationSec: 0.7, from: -180, to: 0, easing },
          { id: 'hero-subject', durationSec: 0.8, from: 0.85, to: 1.0, easing },
          { id: 'fg-hud', durationSec: 0.5, from: 160, to: 0, easing },
        ])
        json(res, 200, { ok: true, ...tl.evaluate(t), easings: Object.keys(EASINGS) }); return
      }
      if (path === '/api/studio/rules') {
        const presetId = url.searchParams.get('preset')
        if (presetId) {
          if (reqMethod !== 'POST') { json(res, 405, { ok: false, error: 'rule preset requires POST with csrf token' }, { allow: 'POST' }); return }
          const resPreset = applyRulePreset(presetId)
          if (!resPreset) { json(res, 400, { ok: false, error: `unknown preset: ${presetId}` }); return }
          updateStudioConfig({ rules: resPreset.applied }, resolvedDataRoot)
          json(res, 200, { ok: true, preset: resPreset.presetId, presets: Object.values(RULE_PRESETS).map(p => ({ id: p.id, label: p.label, description: p.description })), rules: Object.values(STUDIO_RULE_TOGGLES), effectiveSwitches: resolveEffectiveSwitchState(getStudioConfig(), STUDIO_RULE_TOGGLES) })
          return
        }
        const ruleId = url.searchParams.get('id')
        const enabledParam = url.searchParams.get('enabled')
        if (ruleId && STUDIO_RULE_TOGGLES[ruleId] && enabledParam !== null) {
          if (reqMethod !== 'POST') { json(res, 405, { ok: false, error: 'rule toggle requires POST with csrf token' }, { allow: 'POST' }); return }
          const nextEnabled = enabledParam === 'true' || enabledParam === '1'
          setRuleToggle(ruleId, nextEnabled)
          persistRuleToggle(ruleId, nextEnabled, resolvedDataRoot)
        }
        json(res, 200, { ok: true, presets: Object.values(RULE_PRESETS).map(p => ({ id: p.id, label: p.label, description: p.description })), rules: Object.values(STUDIO_RULE_TOGGLES), effectiveSwitches: resolveEffectiveSwitchState(getStudioConfig(), STUDIO_RULE_TOGGLES) })
        return
      }

      if (path === '/api/studio/config') {
        loadStudioConfig(resolvedDataRoot)
        if (reqMethod === 'POST') {
          let body = ''
          for await (const chunk of req) {
            body += chunk
            if (body.length > 65536) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
          }
          let parsed = {}
          try { parsed = body ? JSON.parse(body) : {} } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) { json(res, 400, { ok: false, error: 'request body must be a JSON object' }); return }
          try {
            const updated = updateStudioConfig(parsed, resolvedDataRoot)
            json(res, 200, { ok: true, config: updated, effectiveSwitches: resolveEffectiveSwitchState(updated, STUDIO_RULE_TOGGLES) })
          } catch (err) {
            json(res, 400, { ok: false, error: err?.message || String(err) })
          }
          return
        }
        { const cfg = getStudioConfig(); json(res, 200, { ok: true, config: cfg, effectiveSwitches: resolveEffectiveSwitchState(cfg, STUDIO_RULE_TOGGLES) }) }
        return
      }

      if (path === '/api/studio/output-files') {
        loadStudioConfig(resolvedDataRoot)
        const cfg = getStudioConfig()
        json(res, 200, { ok: true, ...listMappedOutputFiles({ rootDir: cfg.outputDir }) })
        return
      }

      if (path === '/api/studio/tool-logs') {
        const limit = Number(url.searchParams.get('limit') || 60)
        json(res, 200, { ok: true, logs: getToolLogs({ limit }) })
        return
      }

      if (path === '/api/studio/logs-stream') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive',
        })
        const send = () => {
          try {
            res.write(`data: ${JSON.stringify({ ok: true, logs: getToolLogs({ limit: 40 }) })}\n\n`)
          } catch {}
        }
        send()
        const timer = setInterval(send, 2000)
        if (typeof timer.unref === 'function') timer.unref()
        req.on('close', () => { clearInterval(timer); try { res.end() } catch {} })
        return
      }

      if (path === '/api/studio/cli-map') {
        loadStudioConfig(resolvedDataRoot)
        json(res, 200, { ok: true, ...buildCliMappingSnapshot() })
        return
      }

      if (path === '/api/studio/setup-wizard') {
        loadStudioConfig(resolvedDataRoot)
        const cfg = getStudioConfig()
        const diag = await getDiagnosticsPayload().catch(() => null)
        const checks = Array.isArray(diag?.checks) ? diag.checks : []
        const readyCount = checks.filter(c => c.ok).length
        const missing = checks.filter(c => !c.ok).map(c => c.id)
        const guide = await loadConfigGuide(resolvedDataRoot).catch(() => null)
        const colabCredRef = Boolean(guide?.colab?.credentialRef)
        const steps = [
          { id: 'env', title: '基础环境检测', status: checks.length && readyCount === checks.length ? 'done' : 'pending', detail: checks.length ? `FFmpeg/ffprobe/Chromium 等检测 ${readyCount}/${checks.length} 就绪${missing.length ? '，未就绪：' + missing.join('、') : ''}` : '诊断不可用（diagnostics unavailable）' },
          { id: 'output', title: '渲染输出目录', status: cfg.outputDir ? 'done' : 'pending', detail: `${cfg.outputDir || '未配置'}${cfg.explicitOutputDir ? '（用户指定）' : '（默认 harness 工作区 dsh-outputs）'} · 分类：${(cfg.subfolders || []).join(' / ')}` },
          { id: 'colab', title: 'Colab 远端渲染（可选）', status: cfg.colab?.enabled && cfg.colab?.endpoint ? 'done' : 'optional', detail: `${cfg.colab?.endpoint || '未配置（不影响本机渲染与本机 AE）'}${colabCredRef ? ' · 凭证引用已登记' : ' · 凭证引用未登记（配置引导页填写）'}${cfg.colab?.preferLocalAe !== false ? ' · 本机 AE 保留直连' : ''}` },
          { id: 'rules', title: '规则与提示词开关', status: 'done', detail: `已启用 ${Object.values(STUDIO_RULE_TOGGLES).filter(r => r.enabled).length} / ${Object.keys(STUDIO_RULE_TOGGLES).length} 项（硬规则默认开，关闭即从提示词移除）` },
          { id: 'parse', title: '解析与界面配置入口', status: 'ready', detail: '配置引导：Colab / 音源解析 / 动漫源 / 短视频解析 / 远程 SSH（生产监控视图）' },
        ]
        json(res, 200, { ok: true, steps, doctor: diag, config: cfg, configGuide: guide ? { colabCredentialRefSet: colabCredRef, categories: CONFIG_GUIDE_CATEGORIES.map(c => c.id) } : null })
        return
      }

      if (path === '/api/studio/produce-reel') {
        if (reqMethod !== 'POST') {
          json(res, 405, { ok: false, error: 'produce-reel requires POST with csrf token' }, { allow: 'POST' })
          return
        }
        let body = ''
        for await (const chunk of req) {
          body += chunk
          if (body.length > 65536) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
        }
        let parsed = {}
        try { parsed = body ? JSON.parse(body) : {} } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          json(res, 400, { ok: false, error: 'request body must be a JSON object' })
          return
        }
        try {
          const gate = await authorizeWebuiRoute(path, { projectId: parsed.projectId || null, dir: join(resolvedDataRoot, 'thinking') }, () => runReelPipeline({
            preset: parsed.preset,
            motionProfile: parsed.motionProfile,
            textureStyle: parsed.textureStyle,
            layers: parsed.layers,
            durationSec: parsed.durationSec,
            fps: parsed.fps,
            fourthWall: parsed.fourthWall === true,
            withAudio: parsed.withAudio === true,
            strict: parsed.strict === true,
            strictTaste: parsed.strictTaste === true,
            // Force dryRun & disable render over HTTP for safety
            dryRun: true,
            render: false,
            allowedRoot: resolvedDataRoot,
            dataRoot: resolvedDataRoot,
          }))
          if (!gate.ok) { json(res, 403, { ok: false, error: 'render denied', code: gate.code }); return }
          const pipeRes = gate.result
          const paceSummary = analyzeStagePace(
            { telemetry: pipeRes.telemetry },
            { durationSec: pipeRes.telemetry?.durationSec || pipeRes.summary?.durationSec || 8 },
          )
          const rawManifestStatus = pipeRes.manifest?.status
          const manifestStatus = rawManifestStatus === 'COMMITTED' ? 'PENDING' : (rawManifestStatus || 'PENDING')
          const jobState = pipeRes.ok ? 'CAPTURE_READY' : 'FAILED'
          json(res, 200, {
            ok: pipeRes.ok,
            passed: pipeRes.passed,
            dryRun: true,
            blockedBy: pipeRes.summary.blockedBy,
            manifestStatus,
            jobState,
            paceSummary,
            antiPptGate: pipeRes.antiPptGate,
            tasteGate: pipeRes.tasteGate,
            telemetry: pipeRes.telemetry,
            capturePlan: pipeRes.capturePlan,
            scorecard: formatReelPipelineScorecard(pipeRes),
          })
        } catch (err) {
          json(res, 400, { ok: false, error: String(err?.message || err) })
        }
        return
      }

      if (path === '/api/studio/scaffold-stage') {
        if (reqMethod !== 'POST') {
          json(res, 405, { ok: false, error: 'scaffold-stage requires POST with csrf token' }, { allow: 'POST' })
          return
        }
        let body = ''
        for await (const chunk of req) {
          body += chunk
          if (body.length > 65536) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
        }
        let parsed = {}
        try { parsed = body ? JSON.parse(body) : {} } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          json(res, 400, { ok: false, error: 'request body must be a JSON object' })
          return
        }
        const presetId = String(parsed.preset || '').trim()
        const recipes = listShowcaseRecipes()
        const recipe = recipes.find(r => r.id === presetId)
        if (!recipe) {
          json(res, 400, { ok: false, error: `unknown preset: ${presetId || '(empty)'}` })
          return
        }
        loadStudioConfig(resolvedDataRoot, STUDIO_RULE_TOGGLES)
        const sw = resolveEffectiveSwitchState(getStudioConfig(), STUDIO_RULE_TOGGLES)
        const renderTarget = String(parsed.renderTarget || parsed.target || sw.renderTarget || 'local').toLowerCase()
        try {
          const gate = await authorizeWebuiRoute(path, { projectId: parsed.projectId || null, dir: join(resolvedDataRoot, 'thinking') }, async () => {
          const rawMotionProfile = parsed.motionProfile !== undefined && parsed.motionProfile !== null && parsed.motionProfile !== ''
            ? String(parsed.motionProfile)
            : undefined
          const html = buildScaffoldStageHtml(recipe, {
            title: parsed.title,
            renderTarget,
            durationSec: parsed.durationSec || parsed.duration,
            motionProfile: rawMotionProfile,
            artTextHint: sw.artTextHint.enabled,
            colabRenderHint: sw.colabRenderHint.enabled,
          })
          return { rawMotionProfile, html }
          })
          if (!gate.ok) { json(res, 403, { ok: false, error: 'render denied', code: gate.code }); return }
          const { rawMotionProfile, html } = gate.result
          json(res, 200, {
            ok: true,
            preset: recipe.id,
            technique: recipe.technique,
            renderTarget,
            ...(rawMotionProfile ? { motionProfile: rawMotionProfile } : {}),
            artTextHint: sw.artTextHint.enabled,
            colabRenderHint: sw.colabRenderHint.enabled,
            filename: `dsh-stage-${recipe.id}.html`,
            html,
          })
        } catch (err) {
          json(res, 400, { ok: false, error: err?.message || String(err) })
        }
        return
      }

      if (path === '/api/studio/cli-runs') {
        loadStudioConfig(resolvedDataRoot, STUDIO_RULE_TOGGLES)
        const cfg = getStudioConfig()
        const effectiveSwitches = resolveEffectiveSwitchState(cfg, STUDIO_RULE_TOGGLES)
        if (reqMethod === 'POST') {
          let body = ''
          for await (const chunk of req) {
            body += chunk
            if (body.length > 65536) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
          }
          let parsed = {}
          try { parsed = body ? JSON.parse(body) : {} } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) { json(res, 400, { ok: false, error: 'request body must be a JSON object' }); return }
          try {
            const run = await upsertCliRun(resolvedDataRoot, parsed, {
              defaults: {
                artTextHint: effectiveSwitches.artTextHint.enabled,
                colabRenderHint: effectiveSwitches.colabRenderHint.enabled,
                renderTarget: effectiveSwitches.renderTarget,
              },
            })
            json(res, 200, { ok: true, run, effectiveSwitches })
          } catch (err) {
            json(res, 400, { ok: false, error: err?.message || String(err) })
          }
          return
        }
        const rawRuns = await readCliRuns(resolvedDataRoot)
        json(res, 200, {
          ok: true,
          runs: rawRuns.map(x => resolveCliRunDisplayStatus(x)),
          effectiveSwitches,
        })
        return
      }

      if (path === '/api/studio/cli-runs/prune') {
        if (reqMethod !== 'POST') {
          json(res, 405, { ok: false, error: 'cli-runs prune requires POST with csrf token' }, { allow: 'POST' })
          return
        }
        const cliFile = join(resolvedDataRoot, 'cli-runs.json')
        const backupPath = join(resolvedDataRoot, 'cli-runs.json.bak')
        if (!existsSync(cliFile)) {
          json(res, 200, { ok: true, removed: 0, remaining: 0, backupPath: null })
          return
        }
        let rawCli = ''
        try {
          rawCli = await readFile(cliFile, 'utf8')
        } catch (err) {
          json(res, 500, { ok: false, error: sanitizeErrorMessage(err) })
          return
        }
        let parsed
        try {
          parsed = JSON.parse(rawCli)
        } catch {
          json(res, 400, { ok: false, error: 'cli-runs.json is not valid JSON' })
          return
        }
        if (!Array.isArray(parsed)) {
          json(res, 400, { ok: false, error: 'cli-runs.json must be an array' })
          return
        }
        await mkdir(resolvedDataRoot, { recursive: true })
        await copyFile(cliFile, backupPath)
        const kept = parsed.filter((entry) => {
          if (!entry || typeof entry !== 'object') return false
          const label = entry.topic || entry.outPath || entry.id || ''
          if (isProbeName(label)) return false
          const view = resolveCliRunDisplayStatus(entry)
          if (view.status === 'interrupted' || view.stale === true) return false
          return true
        })
        const removed = parsed.length - kept.length
        const tmpFile = `${cliFile}.tmp.${process.pid}.${Date.now()}`
        await writeFile(tmpFile, JSON.stringify(kept, null, 2), 'utf8')
        await rename(tmpFile, cliFile)
        json(res, 200, { ok: true, removed, remaining: kept.length, backupPath })
        return
      }

      if (path === '/api/studio/projects-overview') {
        const includeProbes = url.searchParams.get('includeProbes') === '1'
        const isProbeName = (val) => {
          const s = String(val || '').trim().toLowerCase()
          if (!s) return false
          const base = s.split(/[\\/]/).pop() || s
          return base === 'probe' || /^probe[-_.]/.test(base) || /[-_.]probe(?:[-_.0-9a-z]*)$/.test(base)
        }
        const rendersDir = join(resolvedDataRoot, 'renders')
        let cliRuns = []
        try {
          const rawCli = await readFile(join(resolvedDataRoot, 'cli-runs.json'), 'utf8')
          const parsed = JSON.parse(rawCli)
          if (Array.isArray(parsed)) cliRuns = parsed.map(x => resolveCliRunDisplayStatus(x))
        } catch {}
        const rawActive = cliRuns.filter(r => r && (r.status === 'running' || r.status === 'queued'))
        const filteredActive = includeProbes ? rawActive : rawActive.filter(r => !isProbeName(r.topic || r.outPath || r.id || ''))
        const dedupMap = new Map()
        for (const r of filteredActive) {
          const key = `${r.command || 'cli'}|${r.stage || r.status || ''}|${r.percent ?? 0}|${r.topic || ''}|${r.outPath || ''}`
          if (dedupMap.has(key)) dedupMap.get(key).repeatCount += 1
          else dedupMap.set(key, { ...r, repeatCount: 1 })
        }
        const activeRuns = [...dedupMap.values()].slice(0, 20)
        const hiddenProbeRunsCount = rawActive.length - rawActive.filter(r => !isProbeName(r.topic || r.outPath || r.id || '')).length
        const historyCli = cliRuns
          .filter(r => r && r.status !== 'running' && r.status !== 'queued')
          .filter(r => includeProbes || !isProbeName(r.topic || r.outPath || r.id || ''))
          .slice(0, 20)
        const allHistoryProjects = []
        try {
          const dirs = await readdir(rendersDir, { withFileTypes: true })
          for (const d of dirs) {
            if (!d.isDirectory()) continue
            const pDir = join(rendersDir, d.name)
            const files = await readdir(pDir).catch(() => [])
            allHistoryProjects.push({ name: d.name, folderPath: pDir, files: files.slice(0, 12), fileCount: files.length, isProbe: isProbeName(d.name), isTest: isTestProjectName(d.name) })
          }
        } catch {}
        const hiddenProbeProjectsCount = allHistoryProjects.filter(x => x.isProbe).length
        const historyProjects = includeProbes ? allHistoryProjects : allHistoryProjects.filter(x => !x.isProbe)
        json(res, 200, { ok: true, includeProbes, activeRuns, historyCli, historyProjects, hiddenProbeRunsCount, hiddenProbeProjectsCount, testProjectCount: allHistoryProjects.filter(x => x.isTest).length, rendersRoot: rendersDir, dataRoot: resolvedDataRoot })
        return
      }

      if (path === '/api/studio/notify-webhook') {
        if (reqMethod !== 'POST') { json(res, 405, { ok: false, error: 'notify-webhook requires POST with csrf token' }, { allow: 'POST' }); return }
        let rawBody = ''
        for await (const chunk of req) {
          rawBody += chunk
          if (rawBody.length > 65536) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
        }
        let parsed = null
        if (rawBody.trim()) {
          try { parsed = JSON.parse(rawBody) } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            json(res, 400, { ok: false, error: 'request body must be a JSON object' })
            return
          }
        }
        const src = parsed || {}
        const webhookUrl = String(src.webhookUrl ?? url.searchParams.get('webhookUrl') ?? '').trim()
        const provider = String(src.provider ?? url.searchParams.get('provider') ?? 'generic').trim() || 'generic'
        const title = String(src.title ?? url.searchParams.get('title') ?? 'DSH Ultimate 3.0 渲染完成').trim() || 'DSH Ultimate 3.0 渲染完成'
        const outputPath = String(src.outputPath ?? url.searchParams.get('outputPath') ?? '').trim()
        if (!webhookUrl) {
          json(res, 400, { ok: false, code: 'missing-webhook-url', error: 'webhookUrl is required' })
          return
        }
        const resHook = await sendRenderWebhook({ webhookUrl, provider, title, outputPath })
        json(res, resHook.ok ? 200 : 400, resHook)
        return
      }

      if (path === '/api/studio/config-guide' || path === '/api/studio/config-guide/test' || path === '/api/studio/config-guide/import-rules') {
        if (reqMethod === 'GET' && path === '/api/studio/config-guide') {
          json(res, 200, { ok: true, categories: CONFIG_GUIDE_CATEGORIES, config: await loadConfigGuide(resolvedDataRoot) })
          return
        }
        if (reqMethod !== 'POST') { json(res, 405, { ok: false, error: 'config-guide changes require POST with csrf token' }, { allow: 'GET, POST' }); return }
        let rawBody = ''
        for await (const chunk of req) {
          rawBody += chunk
          if (rawBody.length > 262144) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
        }
        let parsed = {}
        try { parsed = rawBody ? JSON.parse(rawBody) : {} } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) { json(res, 400, { ok: false, error: 'request body must be a JSON object' }); return }
        try {
          if (path === '/api/studio/config-guide') {
            json(res, 200, { ok: true, categories: CONFIG_GUIDE_CATEGORIES, config: await saveConfigGuide(resolvedDataRoot, parsed.config || parsed) })
          } else if (path === '/api/studio/config-guide/test') {
            const cfg = parsed.config ? await saveConfigGuide(resolvedDataRoot, parsed.config) : await loadConfigGuide(resolvedDataRoot)
            json(res, 200, await testConfigGuideConnection(String(parsed.category || ''), cfg))
          } else {
            const rules = parseKazumiRuleImport(String(parsed.text || ''))
            const cfg = await loadConfigGuide(resolvedDataRoot)
            const byName = new Map(cfg.animeSource.installedRules.map(r => [r.name, r]))
            for (const r of rules) byName.set(r.name, r)
            cfg.animeSource.installedRules = [...byName.values()]
            json(res, 200, { ok: true, imported: rules.map(r => r.name), config: await saveConfigGuide(resolvedDataRoot, cfg) })
          }
        } catch (err) { json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) }) }
        return
      }

      if (path === '/api/studio/tool-taxonomy') {
        const tools = Array.isArray(bridge.listTools) ? await bridge.listTools().catch(() => []) : []
        const taxonomy = buildToolTaxonomy(tools)
        const active = String(new URL(rawUrl, 'http://x').searchParams.get('active') || '').split(',').filter(Boolean)
        json(res, 200, { ok: true, systems: TOOL_SYSTEMS, taxonomy, exposure: exposurePlan(taxonomy, { activeGroups: active }) })
        return
      }
      if (path === '/api/studio/thinking-flow' || path === '/api/studio/thinking-flow/validate' || path === '/api/studio/music-emotion') {
        if (reqMethod === 'GET' && path === '/api/studio/thinking-flow') {
          json(res, 200, { ok: true, flow: defaultThinkingFlow(), principles: ANIMATION_PRINCIPLES_12, ruleOfSix: RULE_OF_SIX })
          return
        }
        if (reqMethod !== 'POST') { json(res, 405, { ok: false, error: 'requires POST with csrf token' }, { allow: 'GET, POST' }); return }
        let rawBody = ''
        for await (const chunk of req) { rawBody += chunk; if (rawBody.length > 262144) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return } }
        let parsed = {}
        try { parsed = rawBody ? JSON.parse(rawBody) : {} } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
        if (path === '/api/studio/music-emotion') {
          if (Array.isArray(parsed.segments) && parsed.segments.length > 1000) { json(res, 400, { ok: false, error: 'too many segments (max 1000)' }); return }
          json(res, 200, analyzeMusicEmotion(parsed.segments || []))
        }
        else json(res, 200, validateThinkingPlan(parsed.plan || parsed, parsed.flow || defaultThinkingFlow()))
        return
      }

      if (path === '/api/studio/folder-mapping') {
        const mediaRoots = typeof bridge.getMediaRoots === 'function' ? await bridge.getMediaRoots().catch(() => []) : (config?.mediaRoots || [])
        json(res, 200, await listVideoFolderMapping({ dataRoot: resolvedDataRoot, mediaRoots }))
        return
      }

      if (path === '/api/studio/projects/delete' || path === '/api/studio/projects/clear') {
        if (reqMethod !== 'POST') { json(res, 405, { ok: false, error: 'project cleanup requires POST with csrf token' }, { allow: 'POST' }); return }
        let rawBody = ''
        for await (const chunk of req) {
          rawBody += chunk
          if (rawBody.length > 65536) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
        }
        let parsed = {}
        try { parsed = rawBody ? JSON.parse(rawBody) : {} } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) { json(res, 400, { ok: false, error: 'request body must be a JSON object' }); return }
        try {
          const result = path.endsWith('/delete')
            ? await deleteVideoProject({ dataRoot: resolvedDataRoot, name: parsed.name, confirm: parsed.confirm })
            : await clearVideoProjects({ dataRoot: resolvedDataRoot, scope: parsed.scope || 'test', confirm: parsed.confirm })
          json(res, 200, result)
        } catch (err) { json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 240) }) }
        return
      }

      if (path === '/api/studio/open-folder') {
        const rawName = url.searchParams.get('name') || ''
        if (!rawName) { json(res, 200, { ok: true, folderPath: join(resolvedDataRoot, 'renders'), note: '可直接将该路径粘贴到文件管理器或终端打开' }); return }
        try {
          const name = validateProjectName(rawName)
          json(res, 200, { ok: true, folderPath: join(resolvedDataRoot, 'renders', name), note: '可直接将该路径粘贴到文件管理器或终端打开' })
        } catch (err) { json(res, 400, { ok: false, error: String(err?.message || err) }) }
        return
      }

      if (path === '/api/studio/media-roots') {
        if (reqMethod === 'POST') {
          let rawBody = ''
          for await (const chunk of req) {
            rawBody += chunk
            if (rawBody.length > 65536) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
          }
          let parsed = null
          if (rawBody.trim()) {
            try { parsed = JSON.parse(rawBody) } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
              json(res, 400, { ok: false, error: 'request body must be a JSON object' })
              return
            }
          }
          const rootsParam = url.searchParams.get('roots')
          let rootsInput = null
          if (parsed && Object.prototype.hasOwnProperty.call(parsed, 'roots')) rootsInput = parsed.roots
          else if (rootsParam !== null) rootsInput = rootsParam
          if (rootsInput !== null && typeof bridge.setMediaRoots === 'function') {
            let roots
            if (Array.isArray(rootsInput)) {
              if (!rootsInput.every(x => typeof x === 'string')) {
                json(res, 400, { ok: false, error: 'roots entries must be strings' })
                return
              }
              roots = rootsInput.map(s => s.trim()).filter(Boolean)
            } else if (typeof rootsInput === 'string') {
              roots = rootsInput.split(',').map(s => s.trim()).filter(Boolean)
            } else {
              json(res, 400, { ok: false, error: 'roots must be an array of strings or comma-separated string' })
              return
            }
            if (roots.some(s => s.includes('\0'))) {
              json(res, 400, { ok: false, error: 'roots entries must not contain null bytes' })
              return
            }
            const saved = await bridge.setMediaRoots(roots)
            json(res, 200, { ok: true, mediaRoots: saved })
            return
          }
          if (rootsInput === null) {
            json(res, 400, { ok: false, error: 'roots is required' })
            return
          }
        }
        const rootsParamGet = url.searchParams.get('roots')
        if (rootsParamGet !== null && typeof bridge.setMediaRoots === 'function') {
          json(res, 405, { ok: false, error: 'setMediaRoots requires POST with csrf token' }, { allow: 'POST' })
          return
        }
        const cur = typeof bridge.getMediaRoots === 'function' ? await bridge.getMediaRoots() : []
        json(res, 200, { ok: true, mediaRoots: cur })
        return
      }

      if (path === '/api/studio/events') {
        const id = String(url.searchParams.get('id') || '').trim().slice(0, 120)
        if (!id || !/^[a-zA-Z0-9._:-]+$/.test(id)) {
          json(res, 400, { ok: false, error: 'valid task id is required' })
          return
        }
        const data = await bridge.getTaskEvents({
          id,
          after: clampInt(url.searchParams.get('after'), 0, 0, 1_000_000),
          limit: clampInt(url.searchParams.get('limit'), 50, 1, 80),
        })
        json(res, 200, data)
        return
      }

      if (path === '/showcase') {
        const html = buildEffectsShowcaseHtml()
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
        res.end(html)
        return
      }

      if (path === '/api/studio/showcase') {
        json(res, 200, getEffectsShowcaseCatalog())
        return
      }

      if (path === '/api/studio/learning') {
        await ensureSelfLearningDirs(resolvedDataRoot)
        const fileParam = url.searchParams.get('file')
        if (fileParam) {
          const note = await readLearningNote({ dataRoot: resolvedDataRoot, relativePath: fileParam })
          json(res, 200, note)
          return
        }
        const cat = url.searchParams.get('category') || ''
        const listing = await listLearningNotes({ dataRoot: resolvedDataRoot, category: cat })
        json(res, 200, listing)
        return
      }

      if (path === '/tools') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
        res.end(buildToolsPanelHtml().replace('</head>', `<script>window.__DSH_CSRF_TOKEN__=${JSON.stringify(csrfToken)};</script></head>`))
        return
      }

      if (path === '/api/studio/sources') {
        let bodyObj = null
        if (reqMethod === 'POST') {
          let rawBody = ''
          for await (const chunk of req) {
            rawBody += chunk
            if (rawBody.length > 65536) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
          }
          if (rawBody.trim()) {
            try { bodyObj = JSON.parse(rawBody) } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
            if (!bodyObj || typeof bodyObj !== 'object' || Array.isArray(bodyObj)) {
              json(res, 400, { ok: false, error: 'request body must be a JSON object' })
              return
            }
          }
        }
        const src = bodyObj || {}
        const action = String(src.action ?? url.searchParams.get('action') ?? '').trim()
        if (['addAudio', 'removeAudio', 'addKazumi', 'removeKazumi'].includes(action) && reqMethod !== 'POST') {
          json(res, 405, { ok: false, error: 'source mutation requires POST with csrf token' }, { allow: 'POST' }); return
        }
        let actionResult = null
        if (action === 'addAudio') {
          const sourceUrlVal = src.sourceUrl ?? url.searchParams.get('sourceUrl') ?? undefined
          actionResult = mediaRegistry.addAudioSource({
            name: String(src.name ?? url.searchParams.get('name') ?? ''),
            format: String(src.format ?? url.searchParams.get('format') ?? 'musicfree'),
            sourceUrl: sourceUrlVal !== undefined ? String(sourceUrlVal) : undefined,
          })
        } else if (action === 'removeAudio') {
          actionResult = mediaRegistry.removeAudioSource(String(src.id ?? url.searchParams.get('id') ?? ''))
        } else if (action === 'addKazumi') {
          actionResult = mediaRegistry.addKazumiRepo({
            id: String(src.id ?? url.searchParams.get('id') ?? ''),
            name: String(src.name ?? url.searchParams.get('name') ?? ''),
            indexUrl: String(src.indexUrl ?? url.searchParams.get('indexUrl') ?? ''),
          })
        } else if (action === 'removeKazumi') {
          actionResult = mediaRegistry.removeKazumiRepo(String(src.id ?? url.searchParams.get('id') ?? ''))
        }
        const checkVideo = src.classifyUrl ?? url.searchParams.get('classifyUrl')
        const autoPolicy = evaluateAutoMusicPolicy({
          autoMusicEnabled: Boolean(STUDIO_RULE_TOGGLES.autoMusicSelect?.enabled),
          userUploadedAudio: src.userUploadedAudio === true || src.userUploadedAudio === '1' || url.searchParams.get('userUploadedAudio') === '1',
          userSpecifiedMusic: src.userSpecifiedMusic === true || src.userSpecifiedMusic === '1' || url.searchParams.get('userSpecifiedMusic') === '1',
        })
        json(res, actionResult && actionResult.ok === false ? 400 : 200, {
          ...mediaRegistry.snapshot(),
          actionResult,
          autoMusicPolicy: autoPolicy,
          classifiedUrl: checkVideo ? classifyVideoPlatformUrl(String(checkVideo)) : null,
        })
        return
      }

      if (path === '/api/studio/aesthetic-guide') {
        const hasLoc = url.searchParams.get('hasLocation') === '1'
        json(res, 200, buildAestheticSearchGuide({
          comprehensive: Boolean(STUDIO_RULE_TOGGLES.comprehensiveWebSearch?.enabled),
          hasRealLocation: hasLoc,
        }))
        return
      }

      if (path === '/api/studio/review-notes') {
        let bodyObj = null
        if (reqMethod === 'POST') {
          let rawBody = ''
          for await (const chunk of req) {
            rawBody += chunk
            if (rawBody.length > 65536) { json(res, 413, { ok: false, error: 'payload too large' }, { connection: 'close' }); return }
          }
          if (rawBody.trim()) {
            try { bodyObj = JSON.parse(rawBody) } catch { json(res, 400, { ok: false, error: 'invalid JSON' }); return }
            if (!bodyObj || typeof bodyObj !== 'object' || Array.isArray(bodyObj)) {
              json(res, 400, { ok: false, error: 'request body must be a JSON object' })
              return
            }
          }
        }
        const src = bodyObj || {}
        const action = String(src.action ?? url.searchParams.get('action') ?? '').trim()
        if (['add', 'resolve', 'clear'].includes(action) && reqMethod !== 'POST') {
          json(res, 405, { ok: false, error: 'review-notes mutation requires POST with csrf token' }, { allow: 'POST' }); return
        }
        if (action === 'add') {
          const created = createFrameReviewNote({
            frame: Number(src.frame ?? url.searchParams.get('frame') ?? 0),
            fps: Number(src.fps ?? url.searchParams.get('fps') ?? 30),
            elementSelector: String(src.elementSelector ?? url.searchParams.get('elementSelector') ?? ''),
            sourceHint: String(src.sourceHint ?? url.searchParams.get('sourceHint') ?? ''),
            severity: String(src.severity ?? url.searchParams.get('severity') ?? 'normal'),
            comment: String(src.comment ?? url.searchParams.get('comment') ?? ''),
          })
          if (!created.ok) { json(res, 400, created); return }
          frameReviewNotes.push(created.note)
        } else if (action === 'resolve') {
          const targetId = String(src.id ?? url.searchParams.get('id') ?? '')
          const target = frameReviewNotes.find(n => n.id === targetId)
          if (target) target.status = 'resolved'
        } else if (action === 'clear') {
          frameReviewNotes.length = 0
        }
        json(res, 200, {
          ok: true,
          summary: summarizeReviewNotes(frameReviewNotes),
          notes: frameReviewNotes,
        })
        return
      }

      if (path === '/api/studio/webchannel') {
        const cfg = resolveWebChannelConfig()
        const maxRounds = Number(url.searchParams.get('maxRounds') ?? 2)
        json(res, 200, {
          ok: true,
          policyStatus: 'integrated-webchannel-and-loop',
          proxy: cfg.proxy,
          channels: Object.values(cfg.channels).map(c => ({ id: c.id, label: c.label, port: c.port, host: c.host, service: c.service })),
          exitCodes: WEBCHANNEL_EXIT_CODES,
          pipeline: buildWebChannelPipelinePlan({ engines: ['gpt', 'gemini'], maxRounds }),
          loopPreview: createLoopRoundPlan({ cwd: '.', roundDir: 'rounds', startRound: 1, maxRounds: Math.min(3, Math.max(1, maxRounds)), dryRun: true }),
        })
        return
      }

      if (path === '/api/studio/blender-qa') {
        const arcStartDeg = Number(url.searchParams.get('arcStartDeg') ?? -20)
        const arcEndDeg = Number(url.searchParams.get('arcEndDeg') ?? 70)
        const views = Number(url.searchParams.get('views') ?? 5)
        const ungrounded = url.searchParams.get('ungrounded') === '1'
        const hasHeroFace = url.searchParams.get('hasHeroFace') !== '0'
        const demoObjects = [
          { name: 'hero_desk', sizeM: { x: 1.4, y: 0.7, z: 0.75 }, positionM: { x: 0, y: 0, z: 0 } },
          { name: 'studio_lamp', sizeM: { x: 0.22, y: 0.22, z: 0.45 }, positionM: { x: 0.45, y: 0.1, z: 0.75 }, grounded: false },
        ]
        json(res, 200, {
          ok: true,
          rules: BLENDER_LOOKDEV_RULES,
          sampleValidation: validateBlenderSceneSpec(demoObjects, { ungrounded }),
          arcPlan: buildBlenderCameraArcAuditPlan({ arcStartDeg, arcEndDeg, views, hasHeroFace }),
        })
        return
      }

      if (path === '/api/studio/contracts') {
        const contractId = url.searchParams.get('contractId') || ''
        const platform = url.searchParams.get('platform') || 'bilibili'
        let preview = null
        if (contractId === 'platform-export') {
          preview = buildFfmpegContractArgs('platform-export', { input: 'master.mp4', output: `export_${platform}.mp4`, platform })
        } else if (contractId === 'contact-sheet') {
          preview = buildFfmpegContractArgs('contact-sheet', { input: 'master.mp4', output: 'contact_sheet.png', cols: 4, rows: 3 })
        } else if (contractId === 'loudnorm') {
          preview = buildFfmpegContractArgs('loudnorm', { input: 'master.mp4', output: 'master_loudnorm.mp4' })
        }
        json(res, 200, {
          ok: true,
          verbs: AGENT_RENDER_VERBS,
          contracts: listFfmpegToolContracts(),
          platforms: Object.keys(PLATFORM_EXPORT_PRESETS),
          selfReviewChecklist: SELF_REVIEW_CHECKLIST,
          jianyingEditOps: JIANYING_ALLOWED_EDIT_OPS,
          preview,
        })
        return
      }

      if (path === '/api/studio/camera-previs') {
        const moveId = url.searchParams.get('moveId') || 'CAM06-Orbit'
        const routeType = url.searchParams.get('route') || 'pill-video'
        json(res, 200, {
          ok: true,
          referenceRepo: CAMERA_PREVIS_REFERENCE_REPO,
          moves: CINEMATIC_CAMERA_MOVES,
          prompt: buildPrevisCameraPrompt({ moveId, route: routeType }),
        })
        return
      }

      if (path === '/api/studio/atomstudy') {
        json(res, 200, {
          ok: true,
          module: 'modules/atomstudy',
          integratedIntoMainWebUi: true,
          separateWebUiDisabled: true,
          capabilities: [
            '动效公式/逻辑/参数拆解',
            '画面模糊度与精度变化识别',
            '快速变化动效与黑白闪烁冲击动画逻辑归因',
            '3D 动效层次表达与转场逻辑归纳',
            '音频要素对齐与运镜去 AI 感学习',
          ],
          crossEndBridgeStatus: 'integrated-webchannel-and-loop',
          videoMdSample: url.searchParams.get('demo') === '1' && url.searchParams.get('format') === 'videomd'
            ? formatLayeredVideoMd(buildDeepStudyReport({
                frameStats: [{ meanLuma: 245, meanSat: 0.01 }, { meanLuma: 18, meanSat: 0.01 }, { meanLuma: 242, meanSat: 0.02 }],
                sharpnessCurve: [100, 22, 96],
                motionDeltas: [2, 46, 28, 12, 2],
                fps: 30,
                audioMeta: { bpm: 128 },
              }), { title: 'Auto Study Demo' })
            : null,
          deepReportSample: url.searchParams.get('demo') === '1'
            ? buildDeepStudyReport({
                frameStats: [{ meanLuma: 245, meanSat: 0.01 }, { meanLuma: 18, meanSat: 0.01 }, { meanLuma: 242, meanSat: 0.02 }],
                sharpnessCurve: [100, 22, 96],
                motionDeltas: [2, 46, 28, 12, 2],
                audioMeta: { bpm: 128, key: 'Am', loudnessLufs: -14.0 },
              })
            : null,
        })
        return
      }

      const rawRequestPath = String(req.url || '').split(/[?#]/, 1)[0];
      if (isStaticAssetLikePath(rawRequestPath)) {
        json(res, 404, {
          ok: false,
          error: 'static asset not found',
        });
        return;
      }

      json(res, 404, { ok: false, error: 'not found' })
    } catch (error) {
      json(res, 500, { ok: false, error: sanitizeErrorMessage(error) })
    }
  })

  server.requestTimeout = 15000
  server.headersTimeout = 10000
  server.keepAliveTimeout = 5000

  await new Promise((resolve, reject) => {
    const onError = (err) => { server.off('listening', onListen); reject(err) }
    const onListen = () => { server.off('error', onError); resolve() }
    server.once('error', onError)
    server.once('listening', onListen)
    server.listen(safePort, safeHost)
  })
  server.unref()

  const addr = server.address()
  const actualPort = typeof addr === 'object' && addr ? addr.port : safePort
  const url = `http://${safeHost}:${actualPort}/`

  const handle = {
    host: safeHost,
    port: actualPort,
    url,
    resourceStatus: resources,
    getDiagnostics: getDiagnosticsPayload,
    webUi: {
      ok: resources.ok,
      baseUrl: url,
      dashboard: url,
      diagnostics: `${url}api/studio/diagnostics`,
      plugins: `${url}api/studio/plugins`,
      workflows: `${url}api/studio/workflows`,
      health: `${url}api/studio/health`,
    },
    server,
    close: () => new Promise((resolve) => {
      if (singletonKey && ACTIVE_SERVERS.get(singletonKey) === handle) ACTIVE_SERVERS.delete(singletonKey)
      try {
        server.closeAllConnections?.()
        server.close(() => resolve())
      } catch {
        resolve()
      }
    }),
  }
  if (singletonKey) ACTIVE_SERVERS.set(singletonKey, handle)
  return handle
}
