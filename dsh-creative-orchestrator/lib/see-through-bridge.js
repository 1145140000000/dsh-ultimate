/**
 * Optional external CLI / Colab bridge for shitagaki-lab/see-through
 * (SIGGRAPH 2026, arXiv:2602.03749 — single anime illustration to layered PSD).
 *
 * Strictly zero mandatory dependencies: when not installed locally, every probe
 * and runner reports honest unavailability (`mode: 'local-unavailable'`,
 * `blocked: true`) along with VRAM tier guidance and Colab L4 fallback notes.
 */
import { execFile } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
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
    return existsSync(full) && statSync(full).isFile() ? full : null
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
  const canvasWidth = Math.max(1, Math.round(Number(inputObj.canvasWidth ?? inputObj.width) || 1920))
  const canvasHeight = Math.max(1, Math.round(Number(inputObj.canvasHeight ?? inputObj.height) || 1080))
  const zSpacing = Number.isFinite(Number(inputObj.zSpacing)) ? Number(inputObj.zSpacing) : 0.25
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
      id: String(l.id || l.name || `layer_${index}`),
      name: String(l.name || l.id || `layer_${index}`),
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
