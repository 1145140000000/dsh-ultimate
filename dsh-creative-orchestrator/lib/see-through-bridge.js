/**
 * Optional external CLI / Colab bridge for shitagaki-lab/see-through
 * (SIGGRAPH 2026, arXiv:2602.03749 — single anime illustration to layered PSD).
 *
 * Strictly zero mandatory dependencies: when not installed locally, every probe
 * and runner reports honest unavailability (`mode: 'local-unavailable'`,
 * `blocked: true`) along with VRAM tier guidance and Colab L4 fallback notes.
 */
import { execFile } from 'node:child_process'
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { resolve, join, extname, isAbsolute } from 'node:path'
import { promisify } from 'node:util'
import { auditCutoutPngAlpha } from './frame-pixel-audit.js'

const execFileAsync = promisify(execFile)

export const SEE_THROUGH_UPSTREAM = {
  repo: 'https://github.com/shitagaki-lab/see-through',
  paper: 'arXiv:2602.03749',
  venue: 'SIGGRAPH 2026',
}

export const SEE_THROUGH_VRAM_TIERS = [
  {
    preset: 'standard',
    label: 'Standard (16GB–24GB+ VRAM)',
    script: 'inference/scripts/inference_psd.py',
    recommendedHardware: 'RTX 4090 / A10 / Colab L4 (24GB)',
    notes: 'Full precision layered PSD decomposition.',
  },
  {
    preset: 'offload-12gb',
    label: 'CPU Offload (12GB VRAM)',
    script: 'inference/scripts/inference_psd.py',
    recommendedHardware: '12GB consumer GPU (with --enable_model_cpu_offload)',
    notes: 'Slower per image but avoids OOM on 12GB cards.',
  },
  {
    preset: 'nf4-8gb',
    label: 'NF4 Quantized (8GB VRAM)',
    script: 'inference/scripts/inference_psd_quantized.py',
    recommendedHardware: '8GB consumer GPU (bitsandbytes NF4)',
    notes: 'Uses quantized inference script for low-VRAM GPUs.',
  },
]

export const SEE_THROUGH_SCRIPTS = {
  psd: 'inference/scripts/inference_psd.py',
  psdQuantized: 'inference/scripts/inference_psd_quantized.py',
  partseg: 'heuristic_partseg.py',
}

function isSafePathString(raw) {
  if (typeof raw !== 'string') return false
  const s = raw.trim()
  if (!s || s.includes('\0') || s.includes('\n') || s.includes('\r')) return false
  return true
}

function isSafeTag(tag) {
  return typeof tag === 'string' && /^[A-Za-z0-9_.:/\- ]{1,64}$/.test(tag.trim())
}

function findScriptPath(repoDir, relScript) {
  if (!repoDir) return null
  const full = join(repoDir, relScript)
  try {
    if (!existsSync(full) || !statSync(full).isFile()) return null
    const realRoot = realpathSync(repoDir)
    const realFile = realpathSync(full)
    if (realFile !== realRoot && !realFile.startsWith(realRoot + (realRoot.endsWith('/') ? '' : '/'))) {
      return null
    }
    return full
  } catch {
    return null
  }
}

function resolveDefaultPython(explicitPython) {
  if (isSafePathString(explicitPython)) return explicitPython.trim()
  if (isSafePathString(process.env.SEE_THROUGH_PYTHON)) return process.env.SEE_THROUGH_PYTHON.trim()
  return 'python3'
}

function resolveRepoDir(explicitRepoDir) {
  const candidate = isSafePathString(explicitRepoDir)
    ? explicitRepoDir.trim()
    : (isSafePathString(process.env.SEE_THROUGH_DIR) ? process.env.SEE_THROUGH_DIR.trim() : '')
  if (!candidate) return null
  return resolve(candidate)
}

/**
 * Honestly probes local host availability for shitagaki-lab/see-through.
 * Never fabricates `available: true` when repoDir or required script is absent.
 */
export function probeSeeThrough(options = {}) {
  const repoDir = resolveRepoDir(options.repoDir)
  const python = resolveDefaultPython(options.python)
  const scripts = {
    psd: findScriptPath(repoDir, SEE_THROUGH_SCRIPTS.psd),
    psdQuantized: findScriptPath(repoDir, SEE_THROUGH_SCRIPTS.psdQuantized),
    partseg: findScriptPath(repoDir, SEE_THROUGH_SCRIPTS.partseg),
  }
  const missing = []
  if (!repoDir || !existsSync(repoDir)) missing.push('repoDir (SEE_THROUGH_DIR)')
  if (!scripts.psd) missing.push(SEE_THROUGH_SCRIPTS.psd)
  const available = Boolean(repoDir && scripts.psd)
  const optionalMissing = []
  if (!scripts.psdQuantized) optionalMissing.push(SEE_THROUGH_SCRIPTS.psdQuantized)
  if (!scripts.partseg) optionalMissing.push(SEE_THROUGH_SCRIPTS.partseg)

  return {
    available,
    mode: available ? 'local-cli' : 'local-unavailable',
    repoDir,
    python,
    scripts,
    missing,
    optionalMissing,
    upstream: SEE_THROUGH_UPSTREAM,
    vramTiers: SEE_THROUGH_VRAM_TIERS,
    installHint: available
      ? null
      : `Clone ${SEE_THROUGH_UPSTREAM.repo}, install its Python/CUDA dependencies, and set SEE_THROUGH_DIR=<path> (optional: SEE_THROUGH_PYTHON=<venv/bin/python>). On low-VRAM or CPU-only hosts, run on Colab L4 (24GB) instead.`,
  }
}

/**
 * Builds safe argv command specs (zero shell concatenation) for see-through.
 * Validates `imagePath` existence by default (`requireExists !== false`).
 */
export function buildSeeThroughCommand(input = {}) {
  const presetRaw = String(input.preset || 'standard').trim().toLowerCase()
  const allowedPresets = new Set(['standard', 'offload-12gb', 'nf4-8gb'])
  const preset = allowedPresets.has(presetRaw) ? presetRaw : null
  if (!preset) {
    throw new Error(`unsupported see-through preset: ${presetRaw} (expected standard | offload-12gb | nf4-8gb)`)
  }
  if (!isSafePathString(input.imagePath)) {
    throw new Error('imagePath is required and must be a valid non-empty path without control characters')
  }
  const imagePath = resolve(input.imagePath.trim())
  const requireExists = input.requireExists !== false
  if (requireExists) {
    if (!existsSync(imagePath) || !statSync(imagePath).isFile()) {
      throw new Error(`imagePath does not exist or is not a file: ${imagePath}`)
    }
  }
  const repoDir = resolveRepoDir(input.repoDir) || '/path/to/see-through'
  const python = resolveDefaultPython(input.python)
  const scriptRel = preset === 'nf4-8gb' ? SEE_THROUGH_SCRIPTS.psdQuantized : SEE_THROUGH_SCRIPTS.psd
  const scriptPath = join(repoDir, scriptRel)

  const args = [scriptPath, '--srcp', imagePath, '--save_to_psd']
  if (preset === 'offload-12gb') {
    args.push('--enable_model_cpu_offload')
  }
  if (isSafePathString(input.outputDir)) {
    args.push('--output_dir', resolve(input.outputDir.trim()))
  }

  let partsegCommand = null
  if (input.partseg && typeof input.partseg === 'object') {
    const mode = String(input.partseg.mode || '').trim()
    if (mode !== 'seg_wdepth' && mode !== 'seg_wlr') {
      throw new Error(`unsupported partseg mode: ${mode} (expected seg_wdepth | seg_wlr)`)
    }
    const rawTags = Array.isArray(input.partseg.targetTags) ? input.partseg.targetTags : []
    const targetTags = []
    for (const t of rawTags) {
      if (!isSafeTag(t)) {
        throw new Error(`invalid partseg targetTag: ${String(t)}`)
      }
      targetTags.push(t.trim())
    }
    const partsegArgs = [join(repoDir, SEE_THROUGH_SCRIPTS.partseg), mode]
    if (isSafePathString(input.outputDir)) {
      partsegArgs.push('--srcp', resolve(input.outputDir.trim()))
    } else {
      partsegArgs.push('--srcp', imagePath)
    }
    if (targetTags.length) {
      partsegArgs.push('--target_tags', ...targetTags)
    }
    partsegCommand = { bin: python, args: partsegArgs, mode, targetTags }
  }

  return {
    bin: python,
    args,
    preset,
    scriptRel,
    repoDir,
    imagePath,
    ...(partsegCommand ? { partsegCommand } : {}),
  }
}

/**
 * Organizes exported see-through layer PNGs + pseudo-depth/order metadata into
 * a deterministic 2.5D/3D parallax manifest consumable by DSH-Ultimate or Blender.
 */
export function buildLayeredParallaxManifest(layersInput = {}) {
  const inputObj = Array.isArray(layersInput) ? { layers: layersInput } : (layersInput || {})
  const rawW = Number(inputObj.canvasWidth ?? inputObj.width)
  const rawH = Number(inputObj.canvasHeight ?? inputObj.height)
  const canvasWidth = Number.isFinite(rawW) && rawW > 0 ? Math.max(1, Math.round(rawW)) : 1920
  const canvasHeight = Number.isFinite(rawH) && rawH > 0 ? Math.max(1, Math.round(rawH)) : 1080
  const rawZ = Number(inputObj.zSpacing)
  const zSpacing = Number.isFinite(rawZ) && rawZ >= 0 ? rawZ : 0.25
  const auditAlpha = Boolean(inputObj.auditAlpha)
  const rawLayers = Array.isArray(inputObj.layers) ? inputObj.layers : []

  const normalized = rawLayers.map((layer, index) => {
    const l = layer && typeof layer === 'object' ? layer : {}
    const depth = Number.isFinite(Number(l.depth)) ? Number(l.depth) : index
    const order = Number.isFinite(Number(l.order)) ? Number(l.order) : index
    const pathVal = isSafePathString(l.path) ? l.path.trim() : null
    const x = Number.isFinite(Number(l.x)) ? Number(l.x) : 0
    const y = Number.isFinite(Number(l.y)) ? Number(l.y) : 0
    const width = Number.isFinite(Number(l.width)) ? Math.max(1, Math.round(Number(l.width))) : canvasWidth
    const height = Number.isFinite(Number(l.height)) ? Math.max(1, Math.round(Number(l.height))) : canvasHeight

    let alphaAudit = null
    if (auditAlpha && pathVal && extname(pathVal).toLowerCase() === '.png') {
      const fullPath = isAbsolute(pathVal) ? pathVal : resolve(pathVal)
      if (existsSync(fullPath)) {
        alphaAudit = auditCutoutPngAlpha(fullPath)
      } else {
        alphaAudit = { ok: false, skipped: true, reason: 'file_not_found' }
      }
    }

    return {
      id: String(l.id ?? '').trim() || String(l.name ?? '').trim() || `layer_${index}`,
      name: String(l.name ?? '').trim() || String(l.id ?? '').trim() || `layer_${index}`,
      tag: l.tag ? String(l.tag) : null,
      path: pathVal,
      depth,
      order,
      x,
      y,
      width,
      height,
      opacity: Number.isFinite(Number(l.opacity)) ? Math.max(0, Math.min(1, Number(l.opacity))) : 1,
      blendMode: String(l.blendMode || 'normal'),
      ...(alphaAudit ? { alphaAudit } : {}),
    }
  })

  // Sort back-to-front by depth ascending, then order ascending
  normalized.sort((a, b) => (a.depth - b.depth) || (a.order - b.order))

  const layers = normalized.map((layer, sortedIdx) => ({
    ...layer,
    layerIndex: sortedIdx,
    zOffset: Number((sortedIdx * zSpacing).toFixed(4)),
    parallaxFactor: Number((normalized.length > 1 ? 0.25 + (sortedIdx / (normalized.length - 1)) * 0.75 : 1).toFixed(4)),
  }))

  const flaggedEmptyOrOpaque = layers
    .filter(l => l.alphaAudit && l.alphaAudit.ok === false && !l.alphaAudit.skipped)
    .map(l => l.id)

  return {
    schema: 'dsh.layered-parallax-manifest.v1',
    source: 'see-through',
    upstream: SEE_THROUGH_UPSTREAM,
    canvas: { width: canvasWidth, height: canvasHeight },
    zSpacing,
    layerCount: layers.length,
    layers,
    ...(auditAlpha ? { alphaAuditSummary: { checked: layers.filter(l => l.alphaAudit && !l.alphaAudit.skipped).length, flagged: flaggedEmptyOrOpaque } } : {}),
  }
}

async function defaultProcessRunner(bin, args, opts = {}) {
  const { stdout, stderr } = await execFileAsync(bin, args, {
    cwd: opts.cwd,
    timeout: opts.timeoutMs || 10 * 60 * 1000,
    maxBuffer: 16 * 1024 * 1024,
  })
  return { exitCode: 0, stdout: String(stdout || ''), stderr: String(stderr || '') }
}

/**
 * Executes see-through PSD decomposition via safe execFile invocation (or injected
 * `processRunner` in tests). Honestly blocks when not installed locally.
 */
export async function runSeeThroughDecompose(input = {}) {
  const probe = probeSeeThrough({ repoDir: input.repoDir, python: input.python })
  let command = null
  try {
    command = buildSeeThroughCommand({
      ...input,
      repoDir: probe.repoDir || input.repoDir,
      python: probe.python,
      requireExists: input.requireExists !== undefined ? input.requireExists : probe.available,
    })
  } catch (error) {
    if (!probe.available) {
      return {
        ok: false,
        blocked: true,
        executed: false,
        reason: 'invalid_input_and_not_installed',
        error: String(error?.message || error),
        probe,
        colabFallback: {
          recommendedGpu: 'Colab L4 (24GB)',
          upstream: SEE_THROUGH_UPSTREAM.repo,
          note: 'Install see-through in a Colab L4 notebook, run inference_psd.py --save_to_psd, and import exported PNG layers via buildLayeredParallaxManifest().',
        },
      }
    }
    return {
      ok: false,
      blocked: true,
      executed: false,
      reason: 'invalid_input',
      error: String(error?.message || error),
      probe,
    }
  }

  if (!probe.available) {
    return {
      ok: false,
      blocked: true,
      executed: false,
      reason: 'see_through_not_installed',
      probe,
      recommendedCommand: command,
      colabFallback: {
        recommendedGpu: 'Colab L4 (24GB)',
        upstream: SEE_THROUGH_UPSTREAM.repo,
        note: 'Run see-through on Colab L4 (24GB) or an 8GB/12GB local CUDA GPU, then pass exported layer PNGs to buildLayeredParallaxManifest().',
      },
    }
  }

  if (command.partsegCommand && !probe.scripts.partseg) {
    return {
      ok: false,
      blocked: true,
      executed: false,
      reason: 'see_through_partseg_missing',
      missing: [SEE_THROUGH_SCRIPTS.partseg],
      probe,
    }
  }

  const runner = typeof input.processRunner === 'function' ? input.processRunner : defaultProcessRunner
  try {
    const mainRes = await runner(command.bin, command.args, { cwd: probe.repoDir, timeoutMs: input.timeoutMs })
    let partsegRes = null
    if (command.partsegCommand) {
      partsegRes = await runner(command.partsegCommand.bin, command.partsegCommand.args, { cwd: probe.repoDir, timeoutMs: input.timeoutMs })
    }
    return {
      ok: true,
      blocked: false,
      executed: true,
      mode: 'local-cli',
      preset: command.preset,
      command,
      stdout: String(mainRes?.stdout || '').slice(0, 4000),
      stderr: String(mainRes?.stderr || '').slice(0, 2000),
      ...(partsegRes ? { partseg: { stdout: String(partsegRes?.stdout || '').slice(0, 2000), stderr: String(partsegRes?.stderr || '').slice(0, 1000) } } : {}),
      probe,
    }
  } catch (error) {
    return {
      ok: false,
      blocked: false,
      executed: true,
      reason: 'see_through_execution_failed',
      error: String(error?.message || error),
      command,
      probe,
    }
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]))
}

function safeHex(raw, fallback = '#38bdf8') {
  const s = String(raw ?? '').trim()
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(s) ? s : fallback
}

function safeImageUrl(raw) {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || /[\0\r\n]/.test(trimmed)) return null
  // Strip ASCII whitespace/control chars before checking dangerous schemes
  const compact = trimmed.replace(/[\u0000-\u0020]+/g, '').toLowerCase()
  if (/^(javascript|vbscript|file):/.test(compact)) return null
  if (compact.startsWith('data:')) {
    return /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml|avif);base64,/i.test(trimmed) ||
      /^data:image\/svg\+xml[,;]/i.test(trimmed)
      ? trimmed
      : null
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed
  }
  // Reject any other explicit URI scheme (e.g. ftp:, blob:, custom:)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(compact)) return null
  // Allow safe relative paths without protocol-relative //
  if (trimmed.startsWith('//')) return null
  return trimmed
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function placeholderSvgForLayer(layer, accent) {
  const hint = `${layer.id || ''} ${layer.name || ''} ${layer.tag || ''}`.toLowerCase()
  if (/bg|back|sky|env|ground/.test(hint)) {
    return `<svg viewBox="0 0 320 180" class="ps-ph-svg" aria-hidden="true"><defs><linearGradient id="g-${escapeHtml(layer.id)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${accent}" stop-opacity="0.22"/><stop offset="100%" stop-color="#0f172a" stop-opacity="0.1"/></linearGradient></defs><rect x="8" y="8" width="304" height="164" rx="14" fill="url(#g-${escapeHtml(layer.id)})" stroke="${accent}" stroke-opacity="0.35" stroke-dasharray="6 5"/><path d="M16 142 Q90 88 168 124 T304 106 L304 166 L16 166 Z" fill="${accent}" fill-opacity="0.18"/></svg>`
  }
  if (/char|subject|body|person|hero|avatar|fg_main/.test(hint)) {
    return `<svg viewBox="0 0 320 180" class="ps-ph-svg" aria-hidden="true"><circle cx="160" cy="60" r="24" fill="${accent}" fill-opacity="0.35" stroke="${accent}" stroke-width="1.5"/><path d="M116 168 C118 118 134 94 160 94 C186 94 202 118 204 168 Z" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="1.5"/></svg>`
  }
  if (/fg|front|effect|fx|petal|spark|prop/.test(hint)) {
    return `<svg viewBox="0 0 320 180" class="ps-ph-svg" aria-hidden="true"><circle cx="56" cy="48" r="10" fill="${accent}" fill-opacity="0.4"/><circle cx="264" cy="128" r="14" fill="${accent}" fill-opacity="0.32"/><path d="M36 144 L76 112 M244 44 L286 72" stroke="${accent}" stroke-opacity="0.55" stroke-width="2" stroke-linecap="round"/></svg>`
  }
  return `<svg viewBox="0 0 320 180" class="ps-ph-svg" aria-hidden="true"><rect x="44" y="28" width="232" height="124" rx="16" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-opacity="0.4" stroke-dasharray="5 5"/><path d="M64 128 L122 80 L176 118 L224 72 L256 128" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/></svg>`
}

/**
 * Renders a self-contained, zero-CDN interactive 2.5D CSS-3D parallax stage HTML
 * from a `dsh.layered-parallax-manifest.v1` manifest (or raw layer array).
 * Exposes a deterministic `window.renderFrame(t)` for frame-by-frame capture.
 */
export function buildParallaxStageHtml(manifestInput = {}, options = {}) {
  const isNormalized = manifestInput && !Array.isArray(manifestInput) &&
    manifestInput.schema === 'dsh.layered-parallax-manifest.v1' &&
    Array.isArray(manifestInput.layers)
  const manifest = isNormalized ? manifestInput : buildLayeredParallaxManifest(manifestInput)

  const opt = options && typeof options === 'object' ? options : {}
  const rawW = Number(opt.width ?? manifest.canvas?.width)
  const rawH = Number(opt.height ?? manifest.canvas?.height)
  const width = Number.isFinite(rawW) && rawW > 0 ? Math.round(rawW) : 1920
  const height = Number.isFinite(rawH) && rawH > 0 ? Math.round(rawH) : 1080
  const rawDur = Number(opt.durationSec)
  const durationSec = Number.isFinite(rawDur) && rawDur > 0 ? rawDur : 6
  const title = String(opt.title ?? '2.5D 角色视差舞台').trim() || '2.5D 角色视差舞台'
  const subtitle = String(opt.subtitle ?? 'see-through 分层清单 · CSS 3D 景深').trim()
  const accent = safeHex(opt.accent, '#38bdf8')
  const background = safeHex(opt.background, '#070b14')
  const behindSubjectText = String(opt.behindSubjectText ?? '').trim()
  const initialExploded = Boolean(opt.exploded)
  const initialAutoOrbit = opt.autoOrbit !== undefined ? Boolean(opt.autoOrbit) : true

  const sortedLayers = [...manifest.layers].sort((a, b) => {
    const za = Number.isFinite(Number(a.zOffset)) ? Number(a.zOffset) : 0
    const zb = Number.isFinite(Number(b.zOffset)) ? Number(b.zOffset) : 0
    if (za !== zb) return za - zb
    const da = Number.isFinite(Number(a.depth)) ? Number(a.depth) : 0
    const db = Number.isFinite(Number(b.depth)) ? Number(b.depth) : 0
    if (da !== db) return da - db
    return (Number(a.layerIndex ?? a.order ?? 0)) - (Number(b.layerIndex ?? b.order ?? 0))
  })

  // Compute where behindSubjectText is inserted (between background and foreground subject)
  let behindInsertAfterIdx = -1
  if (behindSubjectText && sortedLayers.length > 0) {
    let lastBgIdx = -1
    for (let i = 0; i < sortedLayers.length - 1; i++) {
      const l = sortedLayers[i]
      if (/bg|back|sky|env|ground|wall|scene/i.test(`${l.id || ''} ${l.name || ''} ${l.tag || ''}`)) {
        lastBgIdx = i
      }
    }
    behindInsertAfterIdx = lastBgIdx >= 0
      ? lastBgIdx
      : (sortedLayers.length >= 2 ? 0 : -1)
  }

  let placeholderCount = 0
  const layerMetaForScript = []
  const stackNodes = []

  const buildBehindNode = (zVal, pFactor) => {
    layerMetaForScript.push({
      id: '__behind_subject_text__',
      name: behindSubjectText,
      kind: 'behind-text',
      zOffset: zVal,
      parallaxFactor: pFactor,
    })
    return `<div class="ps-layer ps-behind-text-layer" data-layer-id="__behind_subject_text__" data-layer-kind="behind-text" data-z="${zVal.toFixed(4)}" data-parallax="${pFactor.toFixed(4)}" style="z-index:${stackNodes.length + 1}"><div class="ps-behind-text">${escapeHtml(behindSubjectText)}</div></div>`
  }

  sortedLayers.forEach((layer, idx) => {
    const zOffset = Number.isFinite(Number(layer.zOffset)) ? Number(layer.zOffset) : Number((idx * 0.25).toFixed(4))
    const parallaxFactor = Number.isFinite(Number(layer.parallaxFactor))
      ? Number(layer.parallaxFactor)
      : Number((sortedLayers.length > 1 ? 0.25 + (idx / (sortedLayers.length - 1)) * 0.75 : 1).toFixed(4))
    const opacity = Number.isFinite(Number(layer.opacity)) ? Math.max(0, Math.min(1, Number(layer.opacity))) : 1
    const safeUrl = safeImageUrl(layer.imageUrl ?? layer.url ?? layer.path)
    const isPlaceholder = !safeUrl
    if (isPlaceholder) placeholderCount += 1

    const innerHtml = safeUrl
      ? `<img class="ps-layer-img" src="${escapeHtml(safeUrl)}" alt="${escapeHtml(layer.name || layer.id)}" loading="eager" decoding="async" />`
      : `<div class="ps-placeholder">${placeholderSvgForLayer(layer, accent)}<div class="ps-ph-meta"><span class="ps-ph-badge">示例层占位</span><strong>${escapeHtml(layer.name || layer.id)}</strong><span class="ps-ph-z">z=${zOffset.toFixed(2)} · p=${parallaxFactor.toFixed(2)}</span></div></div>`

    layerMetaForScript.push({
      id: String(layer.id || `layer_${idx}`),
      name: String(layer.name || layer.id || `layer_${idx}`),
      kind: isPlaceholder ? 'placeholder' : 'image',
      zOffset,
      parallaxFactor,
    })

    stackNodes.push(
      `<div class="ps-layer ${isPlaceholder ? 'is-placeholder' : 'is-image'}" data-layer-id="${escapeHtml(layer.id || `layer_${idx}`)}" data-layer-kind="${isPlaceholder ? 'placeholder' : 'image'}" data-z="${zOffset.toFixed(4)}" data-parallax="${parallaxFactor.toFixed(4)}" style="opacity:${opacity};z-index:${stackNodes.length + 1}">${innerHtml}</div>`
    )

    if (idx === behindInsertAfterIdx) {
      const nextLayer = sortedLayers[idx + 1]
      const nextZ = nextLayer && Number.isFinite(Number(nextLayer.zOffset)) ? Number(nextLayer.zOffset) : zOffset + 0.25
      const nextP = nextLayer && Number.isFinite(Number(nextLayer.parallaxFactor)) ? Number(nextLayer.parallaxFactor) : Math.min(1, parallaxFactor + 0.15)
      const midZ = Number(((zOffset + nextZ) / 2).toFixed(4))
      const midP = Number(((parallaxFactor + nextP) / 2).toFixed(4))
      stackNodes.push(buildBehindNode(midZ, midP))
    }
  })

  // If behindSubjectText was provided for a single-layer or empty manifest, place it cleanly behind/on stack
  if (behindSubjectText && behindInsertAfterIdx === -1) {
    stackNodes.unshift(buildBehindNode(0.125, 0.45))
  }

  const stageState = {
    width,
    height,
    durationSec,
    accent,
    exploded: initialExploded,
    autoOrbit: initialAutoOrbit,
    strength: 1,
    behindSubjectText,
    placeholderCount,
    layers: layerMetaForScript,
  }

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)} · 2.5D Parallax Stage</title>
<style>
  :root {
    --ps-bg: ${background};
    --ps-accent: ${accent};
    --ps-ink: #f8fafc;
    --ps-muted: #94a3b8;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%;
    height: 100%;
    background: radial-gradient(circle at 50% 25%, rgba(56,189,248,0.12), var(--ps-bg) 62%);
    color: var(--ps-ink);
    font-family: "Inter", "PingFang SC", "Noto Sans SC", system-ui, sans-serif;
    overflow: hidden;
  }
  .ps-shell {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 18px;
    gap: 12px;
  }
  .ps-hud {
    position: fixed;
    top: 14px;
    left: 16px;
    right: 16px;
    z-index: 80;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    pointer-events: none;
  }
  .ps-title-wrap {
    background: rgba(7, 11, 20, 0.72);
    border: 1px solid rgba(255,255,255,0.12);
    backdrop-filter: blur(10px);
    padding: 8px 12px;
    border-radius: 12px;
  }
  .ps-title { font-size: 14px; font-weight: 800; letter-spacing: 0.02em; }
  .ps-sub { font-size: 11px; color: var(--ps-muted); margin-top: 2px; font-family: ui-monospace, Menlo, monospace; }
  .ps-honest-tag {
    pointer-events: auto;
    font-size: 11px;
    font-family: ui-monospace, Menlo, monospace;
    padding: 5px 10px;
    border-radius: 999px;
    color: #fde68a;
    border: 1px solid rgba(245, 158, 11, 0.45);
    background: rgba(245, 158, 11, 0.14);
  }
  .ps-viewport {
    position: relative;
    width: min(100%, 1040px);
    aspect-ratio: ${width} / ${height};
    max-height: calc(100vh - 118px);
    perspective: 1400px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .ps-stage {
    position: relative;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    border-radius: 18px;
    will-change: transform;
  }
  .ps-layer {
    position: absolute;
    inset: 4% 6%;
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    transform-style: preserve-3d;
    will-change: transform;
    pointer-events: none;
  }
  .ps-layer-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    border-radius: 14px;
    user-select: none;
  }
  .ps-placeholder {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 16px;
    border: 1.5px dashed color-mix(in srgb, var(--ps-accent) 55%, rgba(255,255,255,0.22));
    background: rgba(15, 23, 42, 0.42);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.34);
  }
  .ps-ph-svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .ps-ph-meta {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    text-align: center;
    padding: 8px 12px;
    border-radius: 10px;
    background: rgba(7, 11, 20, 0.72);
    border: 1px solid rgba(255,255,255,0.12);
    font-size: 12px;
  }
  .ps-ph-badge {
    font-size: 9.5px;
    font-family: ui-monospace, Menlo, monospace;
    padding: 1px 6px;
    border-radius: 999px;
    color: #fde68a;
    border: 1px solid rgba(245, 158, 11, 0.45);
    background: rgba(245, 158, 11, 0.14);
  }
  .ps-ph-z { font-size: 10px; color: var(--ps-muted); font-family: ui-monospace, Menlo, monospace; }
  .ps-behind-text-layer { inset: 0; }
  .ps-behind-text {
    font-size: clamp(44px, 12vw, 138px);
    font-weight: 900;
    letter-spacing: -0.03em;
    line-height: 0.92;
    color: rgba(248, 250, 252, 0.9);
    text-shadow: 0 10px 36px rgba(0, 0, 0, 0.45), 0 0 28px color-mix(in srgb, var(--ps-accent) 42%, transparent);
    white-space: nowrap;
    user-select: none;
  }
  .ps-controls {
    position: fixed;
    bottom: 14px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 80;
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    padding: 8px 14px;
    border-radius: 999px;
    background: rgba(7, 11, 20, 0.82);
    border: 1px solid rgba(255,255,255,0.14);
    backdrop-filter: blur(12px);
    font-size: 12px;
  }
  .ps-btn {
    border: 1px solid color-mix(in srgb, var(--ps-accent) 60%, transparent);
    background: color-mix(in srgb, var(--ps-accent) 18%, transparent);
    color: #fff;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
  }
  .ps-btn.active { background: var(--ps-accent); color: #05101d; }
  .ps-range-label { display: inline-flex; align-items: center; gap: 6px; color: var(--ps-muted); font-size: 11px; font-family: ui-monospace, Menlo, monospace; }
  .ps-range-label input[type="range"] { width: 92px; accent-color: var(--ps-accent); }
  .ps-toggle { display: inline-flex; align-items: center; gap: 5px; color: #e2e8f0; cursor: pointer; font-size: 11.5px; }
</style>
</head>
<body>
  <div class="ps-shell">
    <div class="ps-hud">
      <div class="ps-title-wrap">
        <div class="ps-title">${escapeHtml(title)}</div>
        <div class="ps-sub">${escapeHtml(subtitle)} · ${sortedLayers.length} layers · ${width}×${height}</div>
      </div>
      ${placeholderCount > 0 ? `<div class="ps-honest-tag">含 ${placeholderCount} 个示例层占位（非真实抠像）</div>` : ''}
    </div>

    <div class="ps-viewport" id="psViewport">
      <div class="ps-stage" id="psStage" data-exploded="${initialExploded ? '1' : '0'}">
        ${stackNodes.join('\n        ')}
      </div>
    </div>

    <div class="ps-controls" id="psControls">
      <button type="button" class="ps-btn ${initialExploded ? 'active' : ''}" id="toggleExplodeBtn">${initialExploded ? '合拢 Z 轴图层' : '展开 Z 轴图层'}</button>
      <label class="ps-range-label">视差强度
        <input type="range" id="parallaxStrength" min="0" max="2" step="0.05" value="1" />
        <span id="parallaxStrengthVal">1.00</span>
      </label>
      <label class="ps-toggle"><input type="checkbox" id="autoOrbitToggle" ${initialAutoOrbit ? 'checked' : ''} /> 自动呼吸漂移</label>
    </div>
  </div>

<script>
(function () {
  var CONFIG = ${safeJsonForScript(stageState)};
  var stage = document.getElementById('psStage');
  var viewport = document.getElementById('psViewport');
  var explodeBtn = document.getElementById('toggleExplodeBtn');
  var strengthInput = document.getElementById('parallaxStrength');
  var strengthVal = document.getElementById('parallaxStrengthVal');
  var autoOrbitToggle = document.getElementById('autoOrbitToggle');

  var state = {
    exploded: Boolean(CONFIG.exploded),
    autoOrbit: Boolean(CONFIG.autoOrbit),
    strength: Number(CONFIG.strength) || 1,
    targetX: 0,
    targetY: 0,
    curX: 0,
    curY: 0,
    explodeAnim: CONFIG.exploded ? 1 : 0,
    manualMode: false,
  };

  function getLayerElements() {
    if (!stage || typeof stage.querySelectorAll !== 'function') return [];
    return Array.prototype.slice.call(stage.querySelectorAll('.ps-layer'));
  }

  function applyTransforms(nx, ny, explodeFactor, strength, tSec) {
    var rotY = nx * 14 * strength + explodeFactor * 22;
    var rotX = -ny * 10 * strength + explodeFactor * 8;
    var stageScale = 1 - explodeFactor * 0.14;
    if (stage && stage.style) {
      stage.style.transform = 'rotateX(' + rotX.toFixed(3) + 'deg) rotateY(' + rotY.toFixed(3) + 'deg) scale(' + stageScale.toFixed(4) + ')';
      stage.setAttribute && stage.setAttribute('data-exploded', explodeFactor > 0.5 ? '1' : '0');
    }

    var els = getLayerElements();
    var out = [];
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var zRaw = Number(el.getAttribute ? el.getAttribute('data-z') : NaN);
      var pRaw = Number(el.getAttribute ? el.getAttribute('data-parallax') : NaN);
      var meta = CONFIG.layers[i] || { id: 'layer_' + i, zOffset: i * 0.25, parallaxFactor: 0.5 };
      var zOffset = isFinite(zRaw) ? zRaw : Number(meta.zOffset) || 0;
      var pFactor = isFinite(pRaw) ? pRaw : Number(meta.parallaxFactor) || 0.5;
      var breath = Math.sin(tSec * 1.15 + i * 0.65) * 3.5 * (pFactor + 0.2);
      var tx = nx * 42 * pFactor * strength;
      var ty = ny * 26 * pFactor * strength + breath * (state.autoOrbit || state.manualMode ? 1 : 0);
      var tz = (zOffset * (65 + explodeFactor * 280)) - (explodeFactor * 70);
      var tf = 'translate3d(' + tx.toFixed(3) + 'px, ' + ty.toFixed(3) + 'px, ' + tz.toFixed(3) + 'px)';
      if (el.style) el.style.transform = tf;
      out.push({ id: meta.id, x: Number(tx.toFixed(3)), y: Number(ty.toFixed(3)), z: Number(tz.toFixed(3)), transform: tf });
    }
    return {
      t: Number(tSec.toFixed(4)),
      nx: Number(nx.toFixed(5)),
      ny: Number(ny.toFixed(5)),
      explode: Number(explodeFactor.toFixed(4)),
      strength: Number(strength.toFixed(3)),
      layerCount: els.length || CONFIG.layers.length,
      transforms: out,
    };
  }

  // Deterministic frame-by-frame API for Chromium MP4 capture (pure deterministic trig)
  window.renderFrame = function renderFrame(t) {
    state.manualMode = true;
    var tSec = Number(t);
    if (!isFinite(tSec) || tSec < 0) tSec = 0;
    var dur = Number(CONFIG.durationSec) > 0 ? Number(CONFIG.durationSec) : 6;
    var phase = (tSec / dur) * Math.PI * 2;
    var nx = Math.sin(phase) * 0.72;
    var ny = Math.cos(phase * 0.5) * 0.44;
    return applyTransforms(nx, ny, state.exploded ? 1 : state.explodeAnim, state.strength, tSec);
  };

  if (explodeBtn) {
    explodeBtn.addEventListener('click', function () {
      state.exploded = !state.exploded;
      explodeBtn.classList.toggle('active', state.exploded);
      explodeBtn.textContent = state.exploded ? '合拢 Z 轴图层' : '展开 Z 轴图层';
      applyTransforms(state.curX, state.curY, state.exploded ? 1 : 0, state.strength, 0);
    });
  }
  if (strengthInput) {
    strengthInput.addEventListener('input', function () {
      var val = Number(strengthInput.value);
      state.strength = isFinite(val) ? Math.max(0, Math.min(2, val)) : 1;
      if (strengthVal) strengthVal.textContent = state.strength.toFixed(2);
    });
  }
  if (autoOrbitToggle) {
    autoOrbitToggle.addEventListener('change', function () {
      state.autoOrbit = Boolean(autoOrbitToggle.checked);
    });
  }

  function updatePointer(clientX, clientY) {
    if (!viewport || typeof viewport.getBoundingClientRect !== 'function') return;
    var rect = viewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    state.targetX = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
    state.targetY = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));
  }
  if (viewport && typeof viewport.addEventListener === 'function') {
    viewport.addEventListener('mousemove', function (e) { updatePointer(e.clientX, e.clientY); });
    viewport.addEventListener('mouseleave', function () { state.targetX = 0; state.targetY = 0; });
    viewport.addEventListener('touchmove', function (e) {
      if (e.touches && e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    viewport.addEventListener('touchend', function () { state.targetX = 0; state.targetY = 0; });
  }

  var startTs = Date.now();
  function tick() {
    if (state.manualMode) return;
    var tSec = (Date.now() - startTs) / 1000;
    var dur = Number(CONFIG.durationSec) > 0 ? Number(CONFIG.durationSec) : 6;
    var phase = (tSec / dur) * Math.PI * 2;
    var goalX = state.targetX + (state.autoOrbit ? Math.sin(phase) * 0.45 : 0);
    var goalY = state.targetY + (state.autoOrbit ? Math.cos(phase * 0.5) * 0.28 : 0);
    var goalExplode = state.exploded ? 1 : 0;
    state.curX += (goalX - state.curX) * 0.1;
    state.curY += (goalY - state.curY) * 0.1;
    state.explodeAnim += (goalExplode - state.explodeAnim) * 0.12;
    applyTransforms(state.curX, state.curY, state.explodeAnim, state.strength, tSec);
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(tick);
    }
  }

  // Initial deterministic paint
  applyTransforms(0, 0, state.explodeAnim, state.strength, 0);
  if (typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(tick);
  }
})();
</script>
</body>
</html>`
}


function isInsideRoot(realRoot, realTarget) {
  const prefix = realRoot.endsWith('/') ? realRoot : `${realRoot}/`
  return realTarget === realRoot || realTarget.startsWith(prefix)
}

function parseLeadingOrder(filename, fallbackIdx) {
  const m = String(filename || '').match(/(?:^|[^0-9])(\d{1,5})(?:[^0-9]|$)/)
  if (!m) return fallbackIdx
  const n = Number(m[1])
  return Number.isFinite(n) ? n : fallbackIdx
}

/**
 * Safely scans a local see-through output directory (`.png` layers + optional
 * `manifest.json` / `layers.json`), guards against symlink escapes, optionally
 * inlines small PNGs as `data:image/png;base64,...` within a size cap, runs
 * optional non-blocking alpha audits, and returns a standalone parallax stage HTML.
 */
export function buildParallaxStageFromDir(dirPath, options = {}) {
  if (!isSafePathString(dirPath)) {
    return { ok: false, blocked: true, reason: 'invalid_dir_path', dirPath: dirPath ?? null }
  }
  const resolvedDir = resolve(dirPath.trim())
  if (!existsSync(resolvedDir)) {
    return { ok: false, blocked: true, reason: 'dir_not_found', dirPath: resolvedDir }
  }
  let dirStat
  try {
    dirStat = statSync(resolvedDir)
  } catch (error) {
    return { ok: false, blocked: true, reason: 'dir_stat_failed', dirPath: resolvedDir, error: String(error?.message || error) }
  }
  if (!dirStat.isDirectory()) {
    return { ok: false, blocked: true, reason: 'not_a_directory', dirPath: resolvedDir }
  }

  let realRoot
  try {
    realRoot = realpathSync(resolvedDir)
  } catch (error) {
    return { ok: false, blocked: true, reason: 'dir_realpath_failed', dirPath: resolvedDir, error: String(error?.message || error) }
  }

  const opt = options && typeof options === 'object' ? options : {}
  const embedDataUri = Boolean(opt.embedDataUri)
  const rawMaxBytes = Number(opt.maxEmbedBytes)
  const maxEmbedBytes = Number.isFinite(rawMaxBytes) && rawMaxBytes > 0 ? Math.round(rawMaxBytes) : 2 * 1024 * 1024
  const auditAlpha = Boolean(opt.auditAlpha)
  const warnings = []

  // Optional manifest.json / layers.json metadata lookup (strictly inside realRoot)
  let manifestSource = null
  let metaByKey = new Map()
  for (const metaFile of ['manifest.json', 'layers.json']) {
    const metaPath = join(resolvedDir, metaFile)
    if (!existsSync(metaPath)) continue
    try {
      const lst = lstatSync(metaPath)
      if (lst.isSymbolicLink()) {
        const realMeta = realpathSync(metaPath)
        if (!isInsideRoot(realRoot, realMeta)) {
          warnings.push(`已忽略越界符号链接元数据文件: ${metaFile}`)
          continue
        }
      }
      if (!statSync(metaPath).isFile()) continue
      const parsed = JSON.parse(readFileSync(metaPath, 'utf8'))
      const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.layers) ? parsed.layers : [])
      for (const item of arr) {
        if (!item || typeof item !== 'object') continue
        for (const k of [item.file, item.filename, item.path, item.id, item.name]) {
          if (typeof k === 'string' && k.trim()) {
            metaByKey.set(k.trim(), item)
            const base = k.trim().split(/[\\/]/).pop()
            if (base) metaByKey.set(base, item)
          }
        }
      }
      manifestSource = metaFile
      break
    } catch (error) {
      warnings.push(`元数据文件 ${metaFile} 解析失败（已回退文件名排序）: ${String(error?.message || error)}`)
    }
  }

  let entries
  try {
    entries = readdirSync(resolvedDir).sort((a, b) => a.localeCompare(b))
  } catch (error) {
    return { ok: false, blocked: true, reason: 'dir_read_failed', dirPath: resolvedDir, error: String(error?.message || error) }
  }

  const rawLayers = []
  const alphaAudits = []
  let embeddedCount = 0
  let skippedLargeCount = 0
  let skippedSymlinkCount = 0

  entries.forEach((entry, idx) => {
    if (extname(entry).toLowerCase() !== '.png') return
    const fullPath = join(resolvedDir, entry)
    let lst
    try {
      lst = lstatSync(fullPath)
    } catch {
      return
    }
    if (lst.isSymbolicLink()) {
      try {
        const realFile = realpathSync(fullPath)
        if (!isInsideRoot(realRoot, realFile)) {
          skippedSymlinkCount += 1
          warnings.push(`已拦截越界符号链接图层: ${entry}`)
          return
        }
      } catch {
        skippedSymlinkCount += 1
        warnings.push(`已拦截无效符号链接图层: ${entry}`)
        return
      }
    }

    let fst
    try {
      fst = statSync(fullPath)
    } catch {
      return
    }
    if (!fst.isFile()) return

    const stem = entry.slice(0, -4)
    const meta = metaByKey.get(entry) || metaByKey.get(stem) || {}
    const depth = Number.isFinite(Number(meta.depth)) ? Number(meta.depth) : parseLeadingOrder(entry, idx)
    const order = Number.isFinite(Number(meta.order)) ? Number(meta.order) : parseLeadingOrder(entry, idx)

    let imageUrl = entry
    if (embedDataUri) {
      if (fst.size <= maxEmbedBytes) {
        const buf = readFileSync(fullPath)
        imageUrl = `data:image/png;base64,${buf.toString('base64')}`
        embeddedCount += 1
      } else {
        skippedLargeCount += 1
        imageUrl = opt.largeFileFallback === 'null' ? null : entry
        warnings.push(`图层 ${entry} 体积 ${fst.size} B 超过上限 ${maxEmbedBytes} B，未内联为 base64`)
      }
    }

    let alphaResult = null
    if (auditAlpha) {
      alphaResult = auditCutoutPngAlpha(fullPath)
      alphaAudits.push({ id: String(meta.id || stem), file: entry, ...alphaResult })
      if (alphaResult && alphaResult.ok === false) {
        warnings.push(`透明通道筛查提示 (${entry}): ${alphaResult.reason || 'failed'}`)
      }
    }

    rawLayers.push({
      id: String(meta.id || stem),
      name: String(meta.name || stem),
      tag: meta.tag ? String(meta.tag) : null,
      path: entry,
      imageUrl,
      depth,
      order,
      x: meta.x,
      y: meta.y,
      width: meta.width,
      height: meta.height,
      opacity: meta.opacity,
      blendMode: meta.blendMode,
      sizeBytes: fst.size,
      embedded: Boolean(embedDataUri && fst.size <= maxEmbedBytes),
    })
  })

  if (rawLayers.length === 0) {
    return {
      ok: false,
      blocked: true,
      reason: 'no_png_layers',
      dirPath: resolvedDir,
      skippedSymlinkCount,
      warnings,
    }
  }

  const manifest = buildLayeredParallaxManifest({
    canvasWidth: opt.width ?? opt.canvasWidth,
    canvasHeight: opt.height ?? opt.canvasHeight,
    zSpacing: opt.zSpacing,
    auditAlpha: false,
    layers: rawLayers,
  })
  // Carry imageUrl/embedded/sizeBytes onto sorted manifest layers for HTML rendering
  const byId = new Map(rawLayers.map((l) => [l.id, l]))
  manifest.layers = manifest.layers.map((layer) => {
    const src = byId.get(layer.id)
    if (!src) return layer
    return {
      ...layer,
      imageUrl: src.imageUrl,
      embedded: src.embedded,
      sizeBytes: src.sizeBytes,
    }
  })

  const html = buildParallaxStageHtml(manifest, opt)
  return {
    ok: true,
    dirPath: resolvedDir,
    layerCount: manifest.layerCount,
    embeddedCount,
    skippedLargeCount,
    skippedSymlinkCount,
    manifestSource,
    manifest,
    alphaAudits,
    warnings,
    html,
  }
}
