
import { spawn } from 'node:child_process'
import { access, mkdir, stat } from 'node:fs/promises'
import { constants as fsConstants } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createInterface } from 'node:readline'

const DEFAULT_TIMEOUT_MS = 120_000
const DEFAULT_MAX_LOG_BYTES = 64 * 1024
const MCP_PROTOCOL_VERSION = '2024-11-05'

const PRIM_PATH_PATTERN =
  '^/([\\p{L}\\p{N}_][\\p{L}\\p{N}_-]*(/[\\p{L}\\p{N}_][\\p{L}\\p{N}_-]*)*)?$'

const timeSchema = {
  oneOf: [
    { type: 'integer' },
    { type: 'object', properties: { frame: { type: 'integer' } }, required: ['frame'], additionalProperties: false },
    { type: 'string' },
  ],
}

const primPathSchema = { type: 'string', pattern: PRIM_PATH_PATTERN }

const cameraSettingsSchema = {
  type: 'object',
  properties: {
    position: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
    point_of_interest: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
    zoom: { type: 'number' },
    depth_of_field: { type: 'boolean' },
    focus_distance: { type: 'number' },
    aperture: { type: 'number' },
  },
  additionalProperties: true,
}

const lightSettingsSchema = {
  type: 'object',
  properties: {
    light_type: { type: 'string' },
    color: { type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4 },
    intensity: { type: 'number' },
    position: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
    point_of_interest: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
  },
  additionalProperties: true,
}

const paintSchema = {
  oneOf: [
    { type: 'object', properties: { type: { const: 'solid' }, color: { type: 'array', items: { type: 'number' } } }, required: ['type'] },
    { type: 'object', properties: { type: { const: 'linear_gradient' }, stops: { type: 'array' }, start: { type: 'array' }, end: { type: 'array' } }, required: ['type'] },
    { type: 'object', properties: { type: { const: 'radial_gradient' }, stops: { type: 'array' }, center: { type: 'array' }, radius: { type: 'number' } }, required: ['type'] },
    { type: 'object', properties: { type: { const: 'none' } }, required: ['type'] },
  ],
}

const strokeSchema = {
  type: 'object',
  properties: {
    paint: paintSchema,
    width: { type: 'number' },
    line_cap: { type: 'string' },
    line_join: { type: 'string' },
    miter_limit: { type: 'number' },
    dash_array: { type: 'array', items: { type: 'number' } },
    dash_offset: { type: 'number' },
  },
  additionalProperties: true,
}

const fillSchema = {
  type: 'object',
  properties: {
    paint: paintSchema,
    rule: { type: 'string' },
    opacity: { type: 'number' },
  },
  additionalProperties: true,
}

const bezierPathSchema = {
  type: 'object',
  properties: {
    vertices: { type: 'array', items: { type: 'array', items: { type: 'number' } } },
    in_tangents: { type: 'array', items: { type: 'array', items: { type: 'number' } } },
    out_tangents: { type: 'array', items: { type: 'array', items: { type: 'number' } } },
    closed: { type: 'boolean' },
  },
  additionalProperties: true,
}

const featherPointSchema = {
  type: 'object',
  properties: {
    position: { type: 'array', items: { type: 'number' } },
    radius: { type: 'number' },
    tension: { type: 'number' },
    type: { type: 'string' },
  },
  additionalProperties: true,
}

const gradientSchema = {
  type: 'object',
  properties: {
    type: { enum: ['linear', 'radial', 'linear_gradient', 'radial_gradient'] },
    start: { type: 'array', items: { type: 'number' } },
    end: { type: 'array', items: { type: 'number' } },
    center: { type: 'array', items: { type: 'number' } },
    radius: { type: 'number' },
    stops: { type: 'array' },
  },
  additionalProperties: true,
}

const shapeNamesSchema = {
  type: 'array',
  items: { type: 'string' },
}

const newTextStyleSchema = {
  type: 'object',
  properties: {
    font: { type: 'string' },
    font_size: { type: 'number' },
    fill_color: { type: 'array', items: { type: 'number' } },
    stroke_color: { type: 'array', items: { type: 'number' } },
    stroke_width: { type: 'number' },
    faux_bold: { type: 'boolean' },
    faux_italic: { type: 'boolean' },
    tracking: { type: 'number' },
    leading: { type: 'number' },
    baseline_option: { enum: ['normal', 'superscript', 'subscript'] },
    digit_set: { enum: ['default', 'arabic', 'farsi', 'arabic_rtl'] },
    auto_kern: { enum: ['metrics', 'optical', 'none'] },
  },
  additionalProperties: true,
}

const paragraphStyleSchema = {
  type: 'object',
  properties: {
    justification: { type: 'string' },
    first_line_indent: { type: 'number' },
    start_indent: { type: 'number' },
    end_indent: { type: 'number' },
    space_before: { type: 'number' },
    space_after: { type: 'number' },
    leading: { type: 'number' },
    auto_leading: { type: 'boolean' },
    tracking: { type: 'number' },
  },
  additionalProperties: true,
}

const mcpToolSchemas = Object.freeze({
  comp_create: {
    type: 'object',
    properties: {
      adaptive_sample_limit: { type: ['integer', 'null'] },
      bg_color: { type: ['array', 'null'], items: { type: 'number' }, minItems: 4, maxItems: 4 },
      drop_frame: { type: ['boolean', 'null'] },
      duration: { anyOf: [timeSchema, { type: 'null' }] },
      folder: { type: ['string', 'null'] },
      fps: { type: 'number', default: 30 },
      height: { type: 'integer', minimum: 0, default: 1080 },
      label: { type: ['integer', 'null'] },
      name: { type: ['string', 'null'] },
      parent: { anyOf: [primPathSchema, { type: 'null' }] },
      pixel_aspect: { type: ['number', 'null'] },
      preserve_frame_rate: { type: ['boolean', 'null'] },
      preserve_resolution: { type: ['boolean', 'null'] },
      renderer: { type: ['string', 'null'] },
      resolution: { type: ['array', 'null'], items: { type: 'integer', minimum: 0 }, minItems: 2, maxItems: 2 },
      samples_per_frame: { type: ['integer', 'null'] },
      shutter_angle: { type: ['number', 'null'] },
      shutter_phase: { type: ['number', 'null'] },
      start_timecode: { anyOf: [timeSchema, { type: 'null' }] },
      width: { type: 'integer', minimum: 0, default: 1920 },
    },
    additionalProperties: false,
  },

  layer_create: {
    type: 'object',
    properties: {
      camera: cameraSettingsSchema,
      color: { type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4 },
      comp: { ...primPathSchema },
      duration: timeSchema,
      font_size: { type: 'number' },
      footage_markers: { type: 'array' },
      index: { type: 'integer', minimum: 0 },
      kind: { enum: ['shape', 'text', 'solid', 'footage', 'null', 'camera', 'light', 'adjustment', 'pre_comp', 'audio', 'mesh'] },
      label: { type: 'integer' },
      light: lightSettingsSchema,
      name: { type: 'string' },
      pixel_aspect: { type: 'number' },
      point_of_interest: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
      position: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
      position_3d: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
      separate_position: { type: 'boolean', default: false },
      shape: { enum: ['rect', 'ellipse', 'star'] },
      size: { type: 'array', items: { type: 'integer', minimum: 0 }, minItems: 2, maxItems: 2 },
      solids_folder_label: { type: 'integer' },
      solids_folder_name: { type: 'string' },
      source: primPathSchema,
      start: timeSchema,
      text: { type: 'string' },
    },
    required: ['comp', 'kind'],
    additionalProperties: false,
  },

  shape_add: {
    type: 'object',
    properties: {
      bezier: { type: 'boolean', default: false },
      center_anchor: { type: 'boolean' },
      comp: primPathSchema,
      duration: timeSchema,
      fill: fillSchema,
      footage_markers: { type: 'array' },
      index: { type: 'integer', minimum: 0 },
      inner_radius: { type: 'number' },
      inner_roundness: { type: 'number', default: 0 },
      kind: { enum: ['ellipse', 'rect', 'polygon', 'star', 'path'] },
      label: { type: 'integer' },
      layer: primPathSchema,
      name: { type: 'string' },
      names: shapeNamesSchema,
      outer_radius: { type: 'number' },
      outer_roundness: { type: 'number', default: 0 },
      path: bezierPathSchema,
      points: { type: 'integer', minimum: 2 },
      position: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2, default: [0, 0] },
      rotation: { type: 'number', default: 0 },
      roundness: { type: 'number', default: 0 },
      separate_position: { type: 'boolean', default: false },
      size: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
      start: timeSchema,
      stroke: strokeSchema,
      feather_points: { type: 'array', items: featherPointSchema },
      gradient: gradientSchema,
    },
    required: ['comp', 'kind'],
    additionalProperties: false,
  },

  text_create: {
    type: 'object',
    properties: {
      baseline_direction: { enum: ['default', 'upright_roman', 'tate_chu_yoko'] },
      box_size: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
      comp: primPathSchema,
      duration: timeSchema,
      fill_color: { type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4 },
      font: { type: 'string' },
      font_size: { type: 'number' },
      footage_markers: { type: 'array' },
      index: { type: 'integer', minimum: 0 },
      justification: { type: 'string' },
      label: { type: 'integer' },
      line_orientation: { enum: ['horizontal', 'vertical'], default: 'horizontal' },
      name: { type: 'string' },
      paragraph: paragraphStyleSchema,
      position: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
      separate_position: { type: 'boolean', default: false },
      start: timeSchema,
      style: newTextStyleSchema,
      text: { type: 'string' },
    },
    required: ['comp', 'position', 'text'],
    additionalProperties: false,
  },

  render_frame: {
    type: 'object',
    properties: {
      comp: primPathSchema,
      frame: { type: 'integer', default: 0 },
      scale: { type: ['number', 'null'], default: null },
    },
    required: ['comp'],
    additionalProperties: false,
  },
})

function asString(value) {
  return typeof value === 'string' ? value : String(value ?? '')
}

function tailText(value, maxBytes = DEFAULT_MAX_LOG_BYTES) {
  const text = asString(value)
  const buffer = Buffer.from(text, 'utf8')
  if (buffer.length <= maxBytes) return text
  return buffer.subarray(buffer.length - maxBytes).toString('utf8')
}

function parseJsonCandidate(value) {
  if (value && typeof value === 'object') return value
  const text = asString(value).trim()
  if (!text) return null

  try {
    return JSON.parse(text)
  } catch {
    // CLI output can contain human-readable lines before or after its JSON.
  }

  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    try {
      return JSON.parse(lines[i])
    } catch {
      // Continue searching for the last JSON line.
    }
  }

  const first = text.indexOf('{')
  const last = text.lastIndexOf('}')
  if (first >= 0 && last > first) {
    try {
      return JSON.parse(text.slice(first, last + 1))
    } catch {
      return null
    }
  }

  return null
}

function normalizeGpuInfo(raw) {
  const data = parseJsonCandidate(raw) || {}
  const adapters = Array.isArray(data.adapters)
    ? data.adapters
    : Array.isArray(data.gpus)
      ? data.gpus
      : Array.isArray(data.devices)
        ? data.devices
        : []

  const firstAdapter = adapters[0] || data.adapter || data.gpu || null
  const gpuName = asString(
    firstAdapter?.name
    || firstAdapter?.device_name
    || firstAdapter?.deviceName
    || firstAdapter?.description
    || data.gpu_name
    || data.gpuName
    || data.adapter_name
    || '',
  ).trim()

  const featureValues = [
    ...(Array.isArray(data.features) ? data.features : []),
    ...(Array.isArray(firstAdapter?.features) ? firstAdapter.features : []),
  ]

  const features = [...new Set(featureValues.map(item => (
    typeof item === 'string' ? item : asString(item?.name || item?.feature)
  )).filter(Boolean))]

  const limits = data.limits || firstAdapter?.limits || {}
  const performanceLevel = asString(
    data.performance_level
    || data.performanceLevel
    || firstAdapter?.performance_level
    || firstAdapter?.performanceLevel
    || '',
  ).trim() || null

  const available = Boolean(
    data.available
    ?? data.ok
    ?? (adapters.length > 0 || firstAdapter || gpuName),
  )

  return {
    available,
    gpuName: gpuName || null,
    performanceLevel,
    features,
    limits,
    adapters,
    raw: data,
  }
}

function makeAbortError(message = 'operation cancelled') {
  const error = new Error(message)
  error.name = 'AbortError'
  error.code = 'cancelled'
  return error
}

function processError(message, code, details = {}) {
  const error = new Error(message)
  error.code = code
  Object.assign(error, details)
  return error
}

/**
 * Runs a child process with:
 * - timeout and AbortSignal cancellation;
 * - process-tree termination;
 * - bounded stdout/stderr tails;
 * - structured completion metadata.
 *
 * Exit codes are not interpreted here. Callers decide whether a particular
 * non-zero code (for example, BAE render exit code 2) is a partial success.
 */
export function runProcess(command, args = [], options = {}) {
  const {
    cwd,
    env,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal,
    maxLogBytes = DEFAULT_MAX_LOG_BYTES,
    windowsHide = true,
    stdin = null,
    detached = process.platform !== 'win32',
  } = options

  return new Promise((resolvePromise, rejectPromise) => {
    let child = null
    let timer = null
    let settled = false
    let timedOut = false
    let cancelled = false
    let spawnError = null
    let stdout = ''
    let stderr = ''
    const startedAt = Date.now()

    const appendTail = (current, chunk) => tailText(current + chunk.toString('utf8'), maxLogBytes)

    const terminate = () => {
      if (!child || child.exitCode !== null || child.signalCode !== null) return
      try {
        if (process.platform === 'win32' && child.pid) {
          const killer = spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], {
            windowsHide: true,
            stdio: 'ignore',
          })
          killer.unref?.()
        } else if (child.pid && detached) {
          process.kill(-child.pid, 'SIGTERM')
          const killTimer = setTimeout(() => {
            try { process.kill(-child.pid, 'SIGKILL') } catch {}
          }, 750)
          killTimer.unref?.()
        } else {
          child.kill('SIGTERM')
          const killTimer = setTimeout(() => {
            try { child.kill('SIGKILL') } catch {}
          }, 750)
          killTimer.unref?.()
        }
      } catch {
        try { child.kill('SIGKILL') } catch {}
      }
    }

    const cleanup = () => {
      if (timer) clearTimeout(timer)
      timer = null
      if (signal) signal.removeEventListener('abort', onAbort)
    }

    const finish = (result, error = null) => {
      if (settled) return
      settled = true
      cleanup()

      const structured = {
        command,
        args: [...args],
        cwd: cwd || null,
        code: child?.exitCode ?? null,
        signal: child?.signalCode ?? null,
        timedOut,
        cancelled,
        durationMs: Date.now() - startedAt,
        stdout,
        stderr,
        logTail: tailText(`${stdout}\n${stderr}`, maxLogBytes),
        pid: child?.pid ?? null,
      }

      if (error) {
        error.result = structured
        rejectPromise(error)
      } else {
        resolvePromise(structured)
      }
    }

    const onAbort = () => {
      cancelled = true
      terminate()
    }

    if (signal?.aborted) {
      cancelled = true
      finish(null, makeAbortError())
      return
    }

    try {
      child = spawn(command, args, {
        cwd,
        env: env ? { ...process.env, ...env } : process.env,
        windowsHide,
        detached,
        stdio: ['pipe', 'pipe', 'pipe'],
      })
    } catch (error) {
      spawnError = error
      finish(null, processError(
        `failed to spawn ${command}: ${error.message || error}`,
        'spawn-failed',
        { cause: error },
      ))
      return
    }

    child.stdout?.on('data', chunk => {
      stdout = appendTail(stdout, chunk)
    })
    child.stderr?.on('data', chunk => {
      stderr = appendTail(stderr, chunk)
    })

    child.once('error', error => {
      spawnError = error
      finish(null, processError(
        `failed to run ${command}: ${error.message || error}`,
        'spawn-failed',
        { cause: error },
      ))
    })

    child.once('close', (code, closeSignal) => {
      if (settled) return

      if (timedOut) {
        finish(null, processError(
          `${command} timed out after ${timeoutMs}ms`,
          'timeout',
        ))
        return
      }

      if (cancelled) {
        finish(null, makeAbortError())
        return
      }

      const result = {
        command,
        args: [...args],
        cwd: cwd || null,
        code,
        signal: closeSignal,
        timedOut: false,
        cancelled: false,
        durationMs: Date.now() - startedAt,
        stdout,
        stderr,
        logTail: tailText(`${stdout}\n${stderr}`, maxLogBytes),
        pid: child.pid ?? null,
      }

      if (spawnError) {
        finish(null, processError(
          `failed to run ${command}: ${spawnError.message || spawnError}`,
          'spawn-failed',
          { cause: spawnError },
        ))
      } else {
        finish(result)
      }
    })

    if (signal) signal.addEventListener('abort', onAbort, { once: true })

    if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
      timer = setTimeout(() => {
        timedOut = true
        terminate()
      }, timeoutMs)
      timer.unref?.()
    }

    if (stdin !== null && stdin !== undefined) {
      child.stdin?.end(typeof stdin === 'string' || Buffer.isBuffer(stdin) ? stdin : JSON.stringify(stdin))
    } else {
      child.stdin?.end()
    }
  })
}

async function isExecutable(filePath) {
  if (!filePath || typeof filePath !== 'string') return false
  try {
    await access(filePath, fsConstants.X_OK)
    return true
  } catch {
    return false
  }
}

function normalizeResolution(value) {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (value >= 1) return String(Math.round(value))
    if (value >= 0.7) return 'full'
    if (value >= 0.45) return 'half'
    if (value >= 0.3) return 'third'
    return 'quarter'
  }

  const text = String(value).trim().toLowerCase()
  if (['full', 'half', 'third', 'quarter'].includes(text)) return text
  if (/^\d+$/.test(text)) return text
  return null
}

function outputPathFrom(input = {}) {
  return input.outputPath || input.output || input.out || input.filePath || null
}

function parseRenderReport(result) {
  const report = parseJsonCandidate(result.stdout) || parseJsonCandidate(result.stderr) || {}
  const arrayField = name => Array.isArray(report[name]) ? report[name] : []

  return {
    ...report,
    failed_effects: arrayField('failed_effects'),
    failed_footage: arrayField('failed_footage'),
    undrawn_text: arrayField('undrawn_text'),
    missing_fonts: arrayField('missing_fonts'),
    partial: Number(result.code) === 2
      || arrayField('failed_effects').length > 0
      || arrayField('failed_footage').length > 0
      || arrayField('undrawn_text').length > 0
      || arrayField('missing_fonts').length > 0,
  }
}

function normalizeRenderArgs(input = {}) {
  const projectPath = input.projectPath || input.project || input.projectFile
  const comp = input.comp || input.compPath
  const outputPath = outputPathFrom(input)
  const frame = Number.isInteger(input.frame) ? input.frame : 0

  if (!projectPath || typeof projectPath !== 'string') {
    throw new TypeError('render requires projectPath')
  }
  if (!comp || typeof comp !== 'string') {
    throw new TypeError('render requires comp')
  }
  if (!outputPath || typeof outputPath !== 'string' || !outputPath.trim()) {
    throw new TypeError('render requires a non-empty outputPath')
  }

  return {
    projectPath: resolve(projectPath),
    comp,
    outputPath: resolve(outputPath),
    frame,
    time: input.time,
    frames: input.frames,
    format: input.format,
    resolution: normalizeResolution(input.resolution ?? input.scale),
    extraArgs: Array.isArray(input.extraArgs) ? input.extraArgs.map(String) : [],
    timeoutMs: input.timeoutMs,
    signal: input.signal,
    env: input.env,
  }
}

function normalizeExportArgs(input = {}) {
  const projectPath = input.projectPath || input.project || input.projectFile
  const outputPath = outputPathFrom(input)

  if (!projectPath || typeof projectPath !== 'string') {
    throw new TypeError('exportAep requires projectPath')
  }
  if (!outputPath || typeof outputPath !== 'string' || !outputPath.trim()) {
    throw new TypeError('exportAep requires a non-empty outputPath')
  }

  return {
    projectPath: resolve(projectPath),
    outputPath: resolve(outputPath),
    forVersion: input.forVersion || input.version || '26.x',
    timeoutMs: input.timeoutMs,
    signal: input.signal,
    env: input.env,
    extraArgs: Array.isArray(input.extraArgs) ? input.extraArgs.map(String) : [],
  }
}

function resultFailure(result, code = 'process-failed') {
  return {
    ok: false,
    code,
    error: result.stderr || result.stdout || `${result.command} exited with code ${result.code}`,
    exitCode: result.code,
    signal: result.signal,
    durationMs: result.durationMs,
    logTail: result.logTail,
    process: result,
  }
}

function normalizeGpuFailure(result, error) {
  return {
    available: false,
    gpuName: null,
    performanceLevel: null,
    features: [],
    limits: {},
    reason: error?.code || (result?.code === 0 ? 'gpu-unavailable' : 'gpu-probe-failed'),
    error: error?.message || result?.stderr || result?.stdout || 'GPU probe failed',
    logTail: result?.logTail || '',
  }
}

export function createBaeBackend(options = {}) {
  const binaryPath = options.binaryPath || options.baePath || 'bae'
  const defaultTimeoutMs = Number.isFinite(options.timeoutMs)
    ? options.timeoutMs
    : DEFAULT_TIMEOUT_MS
  const maxLogBytes = Number.isFinite(options.maxLogBytes)
    ? options.maxLogBytes
    : DEFAULT_MAX_LOG_BYTES
  const env = options.env || {}
  const projectRoot = options.projectRoot || null

  let lastGpuInfo = null
  let lastVersion = null
  let lastFailure = null
  let disposed = false
  let mcpProcess = null
  let mcpReader = null
  let mcpBuffer = ''
  let mcpNextId = 1
  let mcpReadyPromise = null
  let mcpServerInfo = null
  const mcpPending = new Map()
  let mcpLogTail = ''

  const logMcp = chunk => {
    mcpLogTail = tailText(`${mcpLogTail}${chunk}`, maxLogBytes)
  }

  const ensureActive = () => {
    if (disposed) throw processError('BAE backend disposed', 'backend-disposed')
  }

  const run = (args, runOptions = {}) => runProcess(binaryPath, args, {
    cwd: runOptions.cwd || projectRoot || undefined,
    timeoutMs: runOptions.timeoutMs ?? defaultTimeoutMs,
    maxLogBytes,
    env: { ...env, ...(runOptions.env || {}) },
    signal: runOptions.signal,
  })

  async function getVersion({ signal, timeoutMs } = {}) {
    ensureActive()
    if (lastVersion) return lastVersion

    const result = await run(['--version'], { signal, timeoutMs })
    if (result.code !== 0) {
      lastFailure = resultFailure(result, 'bae-version-probe-failed')
      throw processError(lastFailure.error, 'bae-version-probe-failed', { result })
    }

    const versionText = `${result.stdout}\n${result.stderr}`.trim()
    lastVersion = {
      text: versionText,
      version: versionText.match(/\b\d+\.\d+(?:\.\d+)?(?:[-+][\w.-]+)?\b/)?.[0] || null,
      durationMs: result.durationMs,
      logTail: result.logTail,
    }
    return lastVersion
  }

  async function gpuInfo({ signal, timeoutMs, refresh = false } = {}) {
    ensureActive()
    if (lastGpuInfo && !refresh) return lastGpuInfo

    try {
      // BAE requires --json for machine-readable GPU capability output.
      const result = await run(['gpu-info', '--json'], { signal, timeoutMs })
      if (result.code !== 0) {
        const failure = normalizeGpuFailure(result)
        lastGpuInfo = failure
        lastFailure = failure
        return failure
      }

      const parsed = normalizeGpuInfo(result.stdout)
      lastGpuInfo = {
        ...parsed,
        reason: parsed.available ? null : 'bae-no-gpu',
        durationMs: result.durationMs,
        logTail: result.logTail,
      }
      return lastGpuInfo
    } catch (error) {
      const failure = normalizeGpuFailure(error?.result, error)
      lastGpuInfo = failure
      lastFailure = failure
      return failure
    }
  }

  async function detect({ signal, timeoutMs, refresh = false } = {}) {
    ensureActive()
    let version = null
    let versionError = null

    try {
      version = await getVersion({ signal, timeoutMs })
    } catch (error) {
      versionError = error
    }

    const gpu = await gpuInfo({ signal, timeoutMs, refresh })
    const available = Boolean(version && gpu.available)

    return {
      available,
      backend: 'bae',
      binaryPath,
      version: version?.version || null,
      versionText: version?.text || null,
      gpu,
      gpuName: gpu.gpuName || null,
      performanceLevel: gpu.performanceLevel || null,
      reason: available
        ? null
        : versionError?.code || gpu.reason || 'bae-unavailable',
      error: versionError?.message || gpu.error || null,
    }
  }

  async function capabilities({ signal, timeoutMs, refresh = false } = {}) {
    const detection = await detect({ signal, timeoutMs, refresh })
    return {
      backend: 'bae',
      available: detection.available,
      version: detection.version,
      gpu: detection.gpu,
      gpuName: detection.gpuName,
      performanceLevel: detection.performanceLevel,
      features: detection.gpu?.features || [],
      limits: detection.gpu?.limits || {},
      render: {
        frameRender: true,
        segmentRender: false,
        formats: ['png', 'jpg', 'jpeg', 'webp', 'exr'],
        partialFailureExitCode: 2,
      },
      exportAep: true,
      mcp: true,
      reason: detection.reason,
      error: detection.error,
    }
  }

  async function render(input = {}) {
    ensureActive()
    const args = normalizeRenderArgs(input)
    await mkdir(dirname(args.outputPath), { recursive: true })

    const cliArgs = [
      'render',
      '--comp', args.comp,
      '--frame', String(args.frame),
      '-o', args.outputPath,
    ]

    if (args.time !== undefined && args.time !== null) {
      cliArgs.push('--time', String(args.time))
    }
    if (args.frames !== undefined && args.frames !== null) {
      cliArgs.push('--frames', String(args.frames))
    }
    if (args.format) cliArgs.push('--format', String(args.format))
    if (args.resolution) cliArgs.push('--resolution', args.resolution)

    // BAE's render command supports --json; it is deliberately not replaced
    // with a guessed output flag.
    cliArgs.push('--json', ...args.extraArgs, args.projectPath)

    let result
    try {
      result = await run(cliArgs, {
        signal: args.signal,
        timeoutMs: args.timeoutMs,
        env: args.env,
      })
    } catch (error) {
      lastFailure = {
        code: error.code || 'bae-process-failed',
        error: error.message,
        logTail: error.result?.logTail || '',
      }
      return {
        ok: false,
        backend: 'bae',
        code: lastFailure.code,
        error: error.message,
        logTail: lastFailure.logTail,
        process: error.result || null,
      }
    }

    const report = parseRenderReport(result)

    // BAE exit code 2 is a documented partial-render result. Preserve the
    // report and output artifact instead of treating it as a total failure.
    if (result.code !== 0 && result.code !== 2) {
      const failure = resultFailure(result, 'bae-process-failed')
      lastFailure = failure
      return {
        ...failure,
        backend: 'bae',
        report,
        failed_effects: report.failed_effects,
        failed_footage: report.failed_footage,
        undrawn_text: report.undrawn_text,
        missing_fonts: report.missing_fonts,
      }
    }

    let artifact = null
    try {
      const info = await stat(args.outputPath)
      if (info.isFile() && info.size > 0) {
        artifact = {
          path: args.outputPath,
          size: info.size,
          mtimeMs: info.mtimeMs,
        }
      }
    } catch {
      // A successful exit without an output file is reported as a failure.
    }

    if (!artifact) {
      const failure = {
        ok: false,
        backend: 'bae',
        code: 'bae-output-missing',
        error: `BAE render did not produce a readable output file: ${args.outputPath}`,
        exitCode: result.code,
        logTail: result.logTail,
        process: result,
        report,
      }
      lastFailure = failure
      return failure
    }

    const partial = result.code === 2 || report.partial
    return {
      ok: true,
      partial,
      status: partial ? 'partial' : 'completed',
      backend: 'bae',
      outputPath: args.outputPath,
      artifact,
      report,
      failed_effects: report.failed_effects,
      failed_footage: report.failed_footage,
      undrawn_text: report.undrawn_text,
      missing_fonts: report.missing_fonts,
      durationMs: result.durationMs,
      renderMs: report.render_ms ?? report.renderMs ?? null,
      logTail: result.logTail,
      process: result,
    }
  }

  async function exportAep(input = {}) {
    ensureActive()

    // Validate the output path before resolve() so an empty string cannot
    // silently become the current working directory.
    const rawOutputPath = outputPathFrom(input)
    if (typeof rawOutputPath !== 'string' || !rawOutputPath.trim()) {
      throw new TypeError('exportAep requires a non-empty outputPath')
    }

    const args = normalizeExportArgs(input)
    await mkdir(dirname(args.outputPath), { recursive: true })

    try {
      await access(args.outputPath)
      return {
        ok: false,
        backend: 'bae',
        code: 'bae-output-already-exists',
        error: `BAE export target already exists: ${args.outputPath}`,
        outputPath: args.outputPath,
      }
    } catch {
      // The CLI requires the target .aep file not to exist.
    }

    const cliArgs = [
      'export-aep',
      '--out', args.outputPath,
      '--for', String(args.forVersion),
      ...args.extraArgs,
      args.projectPath,
    ]

    let result
    try {
      result = await run(cliArgs, {
        signal: args.signal,
        timeoutMs: args.timeoutMs,
        env: args.env,
      })
    } catch (error) {
      lastFailure = {
        code: error.code || 'bae-process-failed',
        error: error.message,
        logTail: error.result?.logTail || '',
      }
      return {
        ok: false,
        backend: 'bae',
        code: lastFailure.code,
        error: error.message,
        logTail: lastFailure.logTail,
        process: error.result || null,
      }
    }

    if (result.code !== 0) {
      const failure = resultFailure(result, 'bae-export-failed')
      lastFailure = failure
      return { ...failure, backend: 'bae', outputPath: args.outputPath }
    }

    let artifact = null
    try {
      const info = await stat(args.outputPath)
      if (info.isFile() && info.size > 0) {
        artifact = { path: args.outputPath, size: info.size, mtimeMs: info.mtimeMs }
      }
    } catch {
      // Handled below.
    }

    if (!artifact) {
      return {
        ok: false,
        backend: 'bae',
        code: 'bae-export-output-missing',
        error: `BAE export did not produce a readable .aep file: ${args.outputPath}`,
        outputPath: args.outputPath,
        logTail: result.logTail,
        process: result,
      }
    }

    return {
      ok: true,
      backend: 'bae',
      outputPath: args.outputPath,
      artifact,
      forVersion: args.forVersion,
      durationMs: result.durationMs,
      logTail: result.logTail,
      process: result,
    }
  }

  function mcpRejectAll(error) {
    for (const pending of mcpPending.values()) {
      clearTimeout(pending.timer)
      pending.reject(error)
    }
    mcpPending.clear()
  }

  function stopMcp(reason = 'MCP process stopped') {
    const child = mcpProcess
    mcpProcess = null
    mcpReader?.close()
    mcpReader = null
    mcpReadyPromise = null
    mcpBuffer = ''

    mcpRejectAll(processError(reason, 'mcp-process-stopped'))

    if (child && child.exitCode === null && child.signalCode === null) {
      try {
        if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGTERM')
        else child.kill('SIGTERM')
      } catch {
        try { child.kill('SIGKILL') } catch {}
      }
    }
  }

  function handleMcpLine(line) {
    const trimmed = line.trim()
    if (!trimmed) return

    let message
    try {
      message = JSON.parse(trimmed)
    } catch {
      logMcp(`${trimmed}\n`)
      return
    }

    if (message.id === undefined || message.id === null) return
    const pending = mcpPending.get(message.id)
    if (!pending) return

    mcpPending.delete(message.id)
    clearTimeout(pending.timer)

    if (message.error) {
      pending.reject(processError(
        message.error.message || 'BAE MCP request failed',
        'mcp-rpc-error',
        { rpcError: message.error },
      ))
      return
    }

    pending.resolve(message.result)
  }

  function sendMcpMessage(message) {
    if (!mcpProcess || !mcpProcess.stdin || mcpProcess.stdin.destroyed) {
      throw processError('BAE MCP process is not running', 'mcp-not-running')
    }
    mcpProcess.stdin.write(`${JSON.stringify(message)}\n`)
  }

  function mcpRequest(method, params = {}, requestOptions = {}) {
    ensureActive()
    if (!mcpProcess) {
      return Promise.reject(processError('BAE MCP process is not running', 'mcp-not-running'))
    }

    const id = mcpNextId++
    const timeoutMs = requestOptions.timeoutMs ?? defaultTimeoutMs
    const signal = requestOptions.signal

    return new Promise((resolvePromise, rejectPromise) => {
      if (signal?.aborted) {
        rejectPromise(makeAbortError())
        return
      }

      const timer = setTimeout(() => {
        mcpPending.delete(id)
        rejectPromise(processError(
          `BAE MCP request timed out: ${method}`,
          'timeout',
          { method, logTail: mcpLogTail },
        ))
      }, timeoutMs)
      timer.unref?.()

      const onAbort = () => {
        const pending = mcpPending.get(id)
        if (!pending) return
        mcpPending.delete(id)
        clearTimeout(timer)
        rejectPromise(makeAbortError(`BAE MCP request cancelled: ${method}`))
      }

      if (signal) signal.addEventListener('abort', onAbort, { once: true })

      mcpPending.set(id, {
        timer,
        resolve: value => {
          if (signal) signal.removeEventListener('abort', onAbort)
          resolvePromise(value)
        },
        reject: error => {
          if (signal) signal.removeEventListener('abort', onAbort)
          rejectPromise(error)
        },
      })

      try {
        sendMcpMessage({ jsonrpc: '2.0', id, method, params })
      } catch (error) {
        mcpPending.delete(id)
        clearTimeout(timer)
        if (signal) signal.removeEventListener('abort', onAbort)
        rejectPromise(error)
      }
    })
  }

  async function startMcp(projectPath, createOptions = {}) {
    ensureActive()

    if (mcpProcess) return { started: true, serverInfo: mcpServerInfo }

    if (mcpReadyPromise) return mcpReadyPromise

    mcpReadyPromise = (async () => {
      const args = ['mcp']
      if (projectPath) args.push(resolve(projectPath))

      if (createOptions.create) {
        args.push('--create')
        if (createOptions.name) args.push('--name', String(createOptions.name))
        args.push('--permission', String(createOptions.permission || 'any-layer'))
        args.push('--instructions', String(createOptions.instructions || 'zh'))
      }

      const child = spawn(binaryPath, args, {
        cwd: createOptions.cwd || projectRoot || undefined,
        env: { ...process.env, ...env, ...(createOptions.env || {}) },
        windowsHide: true,
        detached: process.platform !== 'win32',
        stdio: ['pipe', 'pipe', 'pipe'],
      })

      mcpProcess = child
      mcpReader = createInterface({ input: child.stdout })
      mcpReader.on('line', handleMcpLine)
      child.stderr?.on('data', chunk => logMcp(chunk.toString('utf8')))

      child.once('error', error => {
        if (mcpProcess === child) {
          mcpProcess = null
          mcpReadyPromise = null
          mcpRejectAll(processError(
            `failed to start BAE MCP: ${error.message || error}`,
            'mcp-spawn-failed',
            { cause: error, logTail: mcpLogTail },
          ))
        }
      })

      child.once('close', (code, signal) => {
        if (mcpProcess === child) {
          mcpProcess = null
          mcpReader?.close()
          mcpReader = null
          mcpReadyPromise = null
          mcpRejectAll(processError(
            `BAE MCP exited (code=${code}, signal=${signal || 'none'})`,
            'mcp-process-exited',
            { code, signal, logTail: mcpLogTail },
          ))
        }
      })

      const init = await mcpRequest('initialize', {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: {
          name: 'dsh-creative-orchestrator',
          version: '1.0.0',
        },
      }, { timeoutMs: createOptions.timeoutMs })

      mcpServerInfo = init?.serverInfo || null
      sendMcpMessage({
        jsonrpc: '2.0',
        method: 'notifications/initialized',
        params: {},
      })

      return {
        started: true,
        serverInfo: mcpServerInfo,
        capabilities: init?.capabilities || {},
        projectPath: projectPath ? resolve(projectPath) : null,
      }
    })()

    try {
      return await mcpReadyPromise
    } catch (error) {
      stopMcp(error.message)
      throw error
    }
  }

  async function listMcpTools(options = {}) {
    await startMcp(options.projectPath, options.createOptions || {})
    const result = await mcpRequest('tools/list', {}, options)
    return Array.isArray(result?.tools) ? result.tools : []
  }

  async function callMcpTool(name, args = {}, options = {}) {
    if (!Object.prototype.hasOwnProperty.call(mcpToolSchemas, name)) {
      throw new TypeError(`unsupported BAE MCP tool: ${name}`)
    }

    await startMcp(options.projectPath, options.createOptions || {})
    const result = await mcpRequest('tools/call', {
      name,
      arguments: args,
    }, options)

    if (result?.isError) {
      const detail = Array.isArray(result.content)
        ? result.content.map(item => item?.text || '').filter(Boolean).join('\n')
        : 'BAE MCP tool returned an error'
      throw processError(detail, 'mcp-tool-error', {
        tool: name,
        content: result.content || [],
      })
    }

    return result
  }

  async function createProject(input = {}) {
    const projectPath = input.projectPath || input.project || input.path
    if (!projectPath || typeof projectPath !== 'string') {
      throw new TypeError('createProject requires projectPath')
    }

    const started = await startMcp(projectPath, {
      create: true,
      name: input.name || 'dsh-project',
      permission: input.permission || 'any-layer',
      instructions: input.instructions || 'zh',
      timeoutMs: input.timeoutMs,
      cwd: input.cwd,
      env: input.env,
    })

    const tools = await listMcpTools({ timeoutMs: input.timeoutMs })
    return {
      ok: true,
      backend: 'bae',
      projectPath: resolve(projectPath),
      mcp: started,
      tools,
    }
  }

  async function health(options = {}) {
    ensureActive()
    const detection = await detect(options)
    return {
      ok: detection.available,
      backend: 'bae',
      binaryPath,
      version: detection.version,
      gpuName: detection.gpuName,
      performanceLevel: detection.performanceLevel,
      gpu: detection.gpu,
      reason: detection.reason,
      error: detection.error,
      lastFailure,
      mcp: {
        running: Boolean(mcpProcess),
        serverInfo: mcpServerInfo,
        logTail: mcpLogTail,
      },
    }
  }

  async function dispose() {
    if (disposed) return
    disposed = true
    stopMcp('BAE backend disposed')
  }

  return {
    id: 'bae',
    backend: 'bae',
    binaryPath,
    detect,
    capabilities,
    render,
    exportAep,
    health,
    getVersion,
    gpuInfo,
    startMcp,
    listMcpTools,
    callMcpTool,
    createProject,
    stopMcp,
    dispose,
    getMcpToolSchemas: () => mcpToolSchemas,
    getLastFailure: () => lastFailure,
    getLastGpuInfo: () => lastGpuInfo,
    getMcpLogTail: () => mcpLogTail,
  }
}

export { mcpToolSchemas as BAE_MCP_TOOL_SCHEMAS }
