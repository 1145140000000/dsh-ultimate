/**
 * EffectCraft external render backend (experimental, v3.0.430).
 * Third-party: EffectCraft https://github.com/storytold/effectcraft
 * MIT OR Apache-2.0. Independently implemented adapter; no external code copied.
 * Design per GPT conditional-approve + Gemini review (2026-12-31):
 * CLI is the only production execution interface (MCP preview only),
 * internal IR isolates alpha schema drift, four capability categories only,
 * loud gated fallback (never silent), multi-layer artifact acceptance.
 */
import path from 'node:path'

export const EFFECTCRAFT_BACKEND_DEFAULTS = Object.freeze({
  version: '3.0.431',
  advisoryOnly: true,
  hardBlock: false,
  sourceTier: 'measured',
  pinnedVersion: '0.27.0',
  executionInterface: 'cli',
  mcpProductionAllowed: false,
  featureFlag: 'effectcraft-backend-experimental',
})

export const EFFECTCRAFT_CATEGORIES = Object.freeze({
  glow: { verified: true, fallbackRecipe: 'ffmpeg-glow' },
  particles: { verified: true, fallbackRecipe: 'svg-particles' },
  'text-animation': { verified: true, fallbackRecipe: 'svg-text' },
  'transition-mask': { verified: true, fallbackRecipe: 'ffmpeg-xfade-mask' },
})

// Golden evidence 2026-12-31: 640x360/30f real CLI renders, frame-15 stats.
export const EFFECTCRAFT_GOLDEN_EVIDENCE = Object.freeze({
  glow: { frames: 30, mean: 8.86, stdev: 29.65 },
  particles: { frames: 30, mean: 2.24, stdev: 20.25, deterministicByteIdentical: true },
  'text-animation': { frames: 30, mean: 22.02, stdev: 43.17, cjkTextRendered: true },
  'transition-mask': { frames: 30, mean: 73.5, stdev: 42.5 },
  concurrency: 'same-project renders must serialize (concurrency=1); parallel same-project render dropped one output',
})

const SEMANTIC_PARAMS = {
  glowIntensity: [0, 1], particleDensity: [0, 1], motionBlur: [0, 1],
  easingStrength: [0, 1], maskFeather: [0, 1],
}
const AE_INTERNAL = /^(ADBE|AE_|effect\.)/i

import { clampValue as clamp } from './core/spec-engine.js'

export function sanitizeEffectCraftParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = { rejected: [] }
  for (const [k, [lo, hi]] of Object.entries(SEMANTIC_PARAMS)) {
    if (typeof src[k] === 'number' && Number.isFinite(src[k])) out[k] = clamp(src[k], lo, hi)
  }
  for (const k of Object.keys(src)) {
    if (AE_INTERNAL.test(k)) out.rejected.push(k)
  }
  if (typeof src.category === 'string') out.category = src.category.slice(0, 40)
  return out
}

export function routeEffectCraft(input = {}) {
  if (input.true3d) return { backend: 'three', reason: 'true-3d-camera-track' }
  if (input.staticSubtitle) return { backend: 'svg-ffmpeg', reason: 'static-overlay' }
  const cat = EFFECTCRAFT_CATEGORIES[input.category]
  if (!cat) return { backend: 'svg-ffmpeg', reason: 'unverified-category', loud: true }
  if (!cat.verified && !input.allowUnverified) {
    return { backend: 'svg-ffmpeg', reason: 'category-not-yet-golden-verified', loud: true, fallbackRecipe: cat.fallbackRecipe }
  }
  return { backend: 'effectcraft', reason: 'complex-2d', category: input.category }
}

export function buildRenderProject(input = {}) {
  const params = sanitizeEffectCraftParam(input)
  if (params.rejected.length) return { ok: false, error: 'ae-internal-param-rejected', rejected: params.rejected }
  const route = routeEffectCraft(input)
  return {
    ok: true, irVersion: 1, pinnedVersion: EFFECTCRAFT_BACKEND_DEFAULTS.pinnedVersion,
    route, params,
    comp: {
      width: clamp(Math.round(input.width || 1280), 16, 7680),
      height: clamp(Math.round(input.height || 720), 16, 4320),
      fps: clamp(input.fps || 30, 1, 120),
      durationSec: clamp(input.durationSec || 2, 0.1, 600),
    },
  }
}

export function buildCliInvocation({ binaryPath, projectPath, outputPath, workDir, timeoutMs = 120000 } = {}) {
  if (!binaryPath || !path.isAbsolute(binaryPath)) return { ok: false, error: 'binary-must-be-absolute-pinned-path' }
  if (!workDir || !path.isAbsolute(workDir)) return { ok: false, error: 'workdir-must-be-absolute' }
  for (const p of [projectPath, outputPath]) {
    if (!p || !path.isAbsolute(p) || !p.startsWith(workDir + path.sep)) {
      return { ok: false, error: 'path-outside-workdir' }
    }
  }
  const tmpOutput = outputPath.replace(/\.mp4$/i, '') + '.partial.mp4'
  return {
    ok: true, shell: false, file: binaryPath,
    args: ['--project', projectPath, 'render', '--format', 'h264', '--out', tmpOutput],
    timeoutMs: clamp(timeoutMs, 1000, 1800000),
    killProcessGroup: true,
    atomicRename: { from: tmpOutput, to: outputPath },
    resourceLimits: { maxOutputBytes: 2 * 1024 * 1024 * 1024, concurrency: 1 },
  }
}

export function validateArtifactAcceptance(evidence = {}) {
  const layers = ['metadata', 'fullDecode', 'temporal', 'visual', 'audioSync', 'reproducibility']
  const missing = layers.filter((l) => evidence[l] === undefined)
  const failed = layers.filter((l) => evidence[l] === false)
  if (failed.length) return { status: 'fail', failed, missing, advisoryOnly: true, hardBlock: false }
  if (missing.length) return { status: 'not_evaluated', missing, failed, advisoryOnly: true, hardBlock: false }
  return { status: 'pass', missing, failed, advisoryOnly: true, hardBlock: false }
}

export function planFallback({ reason, category, acceptanceFailed, securitySuspected } = {}) {
  if (securitySuspected) return { allowed: false, loud: true, reason: 'security-suspected-no-fallback' }
  if (acceptanceFailed) return { allowed: false, loud: true, reason: 'acceptance-failed-no-fallback' }
  const cat = EFFECTCRAFT_CATEGORIES[category]
  if (!cat?.fallbackRecipe) return { allowed: false, loud: true, reason: 'no-equivalent-recipe' }
  return { allowed: true, loud: true, degraded: true, recipe: cat.fallbackRecipe, reportAs: 'degraded-fallback-not-success', cause: reason || 'backend-failure' }
}

export function validateEffectCraft(input = {}) {
  if (!input || !Object.keys(input).length) {
    return { status: 'not_evaluated', warnings: [], exemptions: [], advisoryOnly: true, hardBlock: false }
  }
  const warnings = []
  if (input.pinnedVersion && input.pinnedVersion !== EFFECTCRAFT_BACKEND_DEFAULTS.pinnedVersion) {
    warnings.push({ code: 'VERSION_DRIFT', message: 'pinned 0.27.0, re-validate before upgrade' })
  }
  if (input.executionInterface === 'mcp') {
    warnings.push({ code: 'MCP_PRODUCTION', message: 'MCP preview only; CLI is production interface' })
  }
  return { status: warnings.length ? 'warn' : 'pass', warnings, exemptions: [], advisoryOnly: true, hardBlock: false }
}

export function buildEffectCraftSnapshot(input = {}) {
  const v = validateEffectCraft(input)
  return {
    status: v.status, warnings: v.warnings, exemptions: v.exemptions,
    cards: [
      { label: '锁定版本', value: EFFECTCRAFT_BACKEND_DEFAULTS.pinnedVersion },
      { label: '生产接口', value: 'CLI only' },
      { label: '能力类别', value: '4 类 golden 已验证启用' },
    ],
  }
}

// --- Linux AE adaptation registry (v3.0.431) ---
export const EFFECTCRAFT_LINUX = Object.freeze({
  platform: 'linux', arch: 'x86_64', pinnedVersion: '0.27.0',
  tarballSha256Prefix: 'dc9374a7',
  downloadUrl: 'https://github.com/storytold/effectcraft/releases',
  autoDownload: false,
})
export function detectLinuxAdapter({ platform, arch, binaryPath, binarySha256, version } = {}) {
  if (platform !== 'linux') return { status: 'unsupported-platform', loud: true, fallback: 'svg-ffmpeg' }
  if (!binaryPath) return { status: 'missing', loud: true, guidance: 'install EffectCraft 0.27.0 Linux tarball from official releases, verify SHA256, set binary path; no auto-download of unverified binaries', downloadUrl: EFFECTCRAFT_LINUX.downloadUrl }
  if (version && version !== EFFECTCRAFT_LINUX.pinnedVersion) return { status: 'version-drift', loud: true, pinnedVersion: EFFECTCRAFT_LINUX.pinnedVersion, found: version }
  if (binarySha256 && !String(binarySha256).startsWith(EFFECTCRAFT_LINUX.tarballSha256Prefix) && binarySha256.length === 64) {
    return { status: 'sha-mismatch-note', loud: true, note: 'tarball hash prefix differs; verify against official SHA256SUMS before use' }
  }
  return { status: 'ready', arch: arch || 'x86_64', binaryPath, pinnedVersion: EFFECTCRAFT_LINUX.pinnedVersion, concurrency: 1 }
}
// Recipe -> EffectCraft JSX translator (DSH plans, CLI renders batch).
export function translateRecipeToJsx(recipe = {}) {
  const route = routeEffectCraft(recipe)
  if (route.backend !== 'effectcraft') return { ok: false, route, fallback: planFallback({ category: recipe.category, reason: route.reason }) }
  const w = clamp(Math.round(recipe.width || 1280), 16, 7680)
  const h = clamp(Math.round(recipe.height || 720), 16, 4320)
  const dur = clamp(recipe.durationSec || 2, 0.1, 600)
  const fps = clamp(recipe.fps || 30, 1, 120)
  const text = JSON.stringify(String(recipe.text || 'DSH').slice(0, 200))
  const lines = [
    `var comp = app.project.items.addComp("dsh-${recipe.category}", ${w}, ${h}, 1, ${dur}, ${fps});`,
    `comp.layers.addSolid([0.05,0.05,0.1], "BG", ${w}, ${h}, 1);`,
  ]
  if (recipe.category === 'particles') {
    lines.push('for (var i=0;i<40;i++){'
      + ' var a=i*Math.PI*2/40;'
      + ' var s=comp.layers.addSolid([1,0.8,0.2],"p"+i,8,8,1);'
      + ` s.property("Position").setValueAtTime(0,[${w / 2},${h / 2}]);`
      + ` s.property("Position").setValueAtTime(${dur},[${w / 2}+Math.cos(a)*${Math.round(w * 0.4)},${h / 2}+Math.sin(a)*${Math.round(h * 0.4)}]);`
      + ' }')
  } else if (recipe.category === 'transition-mask') {
    lines.push(`var m=comp.layers.addSolid([0.9,0.3,0.1],"B",${w},${h},1);`
      + ` m.property("Position").setValueAtTime(0,[${-w/2},${h/2}]);`
      + ` m.property("Position").setValueAtTime(${dur},[${w/2},${h/2}]);`)
  } else {
    lines.push(`var t=comp.layers.addText(${text});`
      + ` t.property("Position").setValueAtTime(0,[${Math.round(w*0.15)},${h/2}]);`
      + ` t.property("Position").setValueAtTime(${dur},[${Math.round(w*0.85)},${h/2}]);`
      + ' t.property("Opacity").setValueAtTime(0,0); t.property("Opacity").setValueAtTime(0.5,100);')
  }
  lines.push('app.project.save(new File("dsh-recipe.ecproj"));')
  return { ok: true, route, jsx: lines.join('\n'), compName: `dsh-${recipe.category}`, concurrency: 1 }
}
