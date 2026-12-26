export const COLOR_GRADE_SCHEMA_VERSION = 1
export const COLOR_GRADE_INTERPOLATIONS = Object.freeze(['nearest', 'trilinear', 'tetrahedral', 'pyramid', 'prism'])
export const COLOR_GRADE_COLOR_SPACES = Object.freeze(['bt709', 'srgb', 'bt2020', 'smpte170m', 'log-bypass'])
export const COLOR_GRADE_OUTPUT_COLOR_SPACES = Object.freeze(['bt709', 'srgb', 'bt2020'])
const CURVE_CHANNELS = Object.freeze(['master', 'red', 'green', 'blue'])
const RGB_KEYS = Object.freeze(['r', 'g', 'b'])
const LUT_SHA256 = /^[a-f0-9]{64}$/
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const round = (value, digits = 4) => Number(value.toFixed(digits))
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

function numberInRange(value, min, max, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError(`${label} must be a finite number`)
  if (value < min || value > max) throw new RangeError(`${label} must be within [${min}, ${max}]`)
  return value
}

function normalizeColorWheel(value, label) {
  if (value == null) return null
  if (!isObject(value)) throw new TypeError(`${label} must be an object or null`)
  for (const key of Object.keys(value)) if (!RGB_KEYS.includes(key)) throw new Error(`unsupported ${label} channel: ${key}`)
  return {
    r: round(numberInRange(value.r ?? 0, -1, 1, `${label}.r`)),
    g: round(numberInRange(value.g ?? 0, -1, 1, `${label}.g`)),
    b: round(numberInRange(value.b ?? 0, -1, 1, `${label}.b`)),
  }
}

function normalizeColorSpace(value, allowed, label) {
  if (value == null) return null
  const text = String(value).toLowerCase()
  if (!allowed.includes(text)) throw new TypeError(`unsupported ${label}: ${value}`)
  return text
}

function normalizeCurve(points, channel) {
  if (!Array.isArray(points) || points.length < 2 || points.length > 17) throw new TypeError(`${channel} curve must contain 2–17 points`)
  const rows = points.map((point, index) => {
    if (!isObject(point)) throw new TypeError(`${channel} curve point ${index} must be an object`)
    return {
      x: numberInRange(point.x, 0, 1, `${channel}[${index}].x`),
      y: numberInRange(point.y, 0, 1, `${channel}[${index}].y`),
    }
  })
  if (Math.abs(rows[0].x) > 1e-9 || Math.abs(rows.at(-1).x - 1) > 1e-9) throw new RangeError(`${channel} curve must start at x=0 and end at x=1`)
  for (let index = 1; index < rows.length; index++) {
    if (rows[index].x <= rows[index - 1].x) throw new RangeError(`${channel} curve x values must be strictly increasing`)
  }
  return rows.map(point => ({ x: round(point.x, 6), y: round(point.y, 6) }))
}

function normalizeLutMetadata(value) {
  if (value == null) return null
  if (!isObject(value)) throw new TypeError('lut metadata must be an object')
  const sha256 = String(value.sha256 || '').toLowerCase()
  if (!LUT_SHA256.test(sha256)) throw new TypeError('lut.sha256 must be a 64-character lowercase SHA-256 digest')
  if (!Number.isSafeInteger(value.size) || value.size < 2 || value.size > 65) throw new RangeError('lut.size must be an integer within [2, 65]')
  const interpolation = value.interpolation || 'tetrahedral'
  if (!COLOR_GRADE_INTERPOLATIONS.includes(interpolation)) throw new TypeError('unsupported LUT interpolation')
  if (value.title != null && typeof value.title !== 'string') throw new TypeError('lut.title must be a string')
  if (value.fileName != null && typeof value.fileName !== 'string') throw new TypeError('lut.fileName must be a string')
  const title = value.title == null ? '' : value.title.slice(0, 120)
  const fileName = value.fileName == null ? '' : value.fileName.slice(0, 160)
  if (/[\\/]/.test(fileName)) throw new TypeError('lut.fileName must be a basename, not a path')
  return { sha256, size: value.size, interpolation, title, fileName }
}

/**
 * Normalize a non-destructive per-clip grade. The output is JSON-safe and deliberately
 * contains no executable FFmpeg fragments or arbitrary filesystem paths.
 */
export function normalizeColorGrade(input = {}) {
  if (input == null) return null
  if (!isObject(input)) throw new TypeError('colorGrade must be an object or null')
  if (input.schemaVersion != null && input.schemaVersion !== COLOR_GRADE_SCHEMA_VERSION) throw new Error('unsupported color grade schemaVersion')
  const allowed = new Set([
    'schemaVersion',
    'exposureEV',
    'contrast',
    'saturation',
    'gamma',
    'temperature',
    'tint',
    'lift',
    'midtones',
    'gain',
    'inputColorSpace',
    'outputColorSpace',
    'curves',
    'lut',
  ])
  for (const key of Object.keys(input)) if (!allowed.has(key)) throw new Error(`unsupported color grade field: ${key}`)

  const curvesInput = input.curves ?? null
  let curves = null
  if (curvesInput != null) {
    if (!isObject(curvesInput)) throw new TypeError('curves must be an object')
    for (const key of Object.keys(curvesInput)) if (!CURVE_CHANNELS.includes(key)) throw new Error(`unsupported curve channel: ${key}`)
    const normalized = {}
    for (const channel of CURVE_CHANNELS) if (curvesInput[channel] != null) normalized[channel] = normalizeCurve(curvesInput[channel], channel)
    curves = Object.keys(normalized).length ? normalized : null
  }

  return {
    schemaVersion: COLOR_GRADE_SCHEMA_VERSION,
    exposureEV: round(numberInRange(input.exposureEV ?? 0, -3, 3, 'exposureEV')),
    contrast: round(numberInRange(input.contrast ?? 1, 0.5, 2, 'contrast')),
    saturation: round(numberInRange(input.saturation ?? 1, 0, 2.5, 'saturation')),
    gamma: round(numberInRange(input.gamma ?? 1, 0.5, 2, 'gamma')),
    temperature: round(numberInRange(input.temperature ?? 0, -100, 100, 'temperature')),
    tint: round(numberInRange(input.tint ?? 0, -100, 100, 'tint')),
    lift: normalizeColorWheel(input.lift, 'lift'),
    midtones: normalizeColorWheel(input.midtones, 'midtones'),
    gain: normalizeColorWheel(input.gain, 'gain'),
    inputColorSpace: normalizeColorSpace(input.inputColorSpace, COLOR_GRADE_COLOR_SPACES, 'inputColorSpace'),
    outputColorSpace: normalizeColorSpace(input.outputColorSpace, COLOR_GRADE_OUTPUT_COLOR_SPACES, 'outputColorSpace'),
    curves,
    lut: normalizeLutMetadata(input.lut),
  }
}

/** Parse a bounded, plain-text Iridas .cube 3D LUT without executing or loading code. */
export function parseCubeLut(source, { maxEntries = 65 ** 3 } = {}) {
  if (typeof source !== 'string') throw new TypeError('LUT source must be UTF-8 text')
  if (Buffer.byteLength(source, 'utf8') > 32 * 1024 * 1024) throw new RangeError('LUT file exceeds 32 MiB')
  const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/)
  if (lines.length > maxEntries + 1000) throw new RangeError('LUT file contains too many lines')
  let title = ''
  let titleSeen = false
  let size = null
  let domainMin = [0, 0, 0]
  let domainMax = [1, 1, 1]
  let domainMinSeen = false
  let domainMaxSeen = false
  let entries = 0
  for (let lineNumber = 0; lineNumber < lines.length; lineNumber++) {
    const line = lines[lineNumber].trim()
    if (!line || line.startsWith('#')) continue
    let match
    if ((match = line.match(/^TITLE\s+(.+)$/i))) {
      if (titleSeen || entries) throw new Error('TITLE must appear at most once before LUT rows')
      titleSeen = true
      const raw = match[1].trim()
      title = raw.startsWith('"') && raw.endsWith('"') ? raw.slice(1, -1).replace(/\\"/g, '"') : raw
      if (title.length > 160) throw new RangeError('LUT title is too long')
      continue
    }
    if ((match = line.match(/^LUT_3D_SIZE\s+(\d+)$/i))) {
      if (size !== null || entries) throw new Error('LUT_3D_SIZE must appear once before LUT rows')
      size = Number(match[1])
      if (!Number.isSafeInteger(size) || size < 2 || size > 65 || size ** 3 > maxEntries) throw new RangeError('LUT_3D_SIZE must be within [2, 65]')
      continue
    }
    if (/^LUT_1D_SIZE\b/i.test(line)) throw new Error('1D LUTs are not supported; provide a 3D .cube LUT')
    if ((match = line.match(/^DOMAIN_(MIN|MAX)\s+(.+)$/i))) {
      if (entries) throw new Error('DOMAIN_MIN/MAX must appear before LUT rows')
      const values = match[2].trim().split(/\s+/).map(Number)
      if (values.length !== 3 || values.some(value => !Number.isFinite(value) || Math.abs(value) > 1e6)) throw new Error(`invalid DOMAIN_${match[1].toUpperCase()} at line ${lineNumber + 1}`)
      if (match[1].toUpperCase() === 'MIN') { if (domainMinSeen) throw new Error('DOMAIN_MIN may only appear once'); domainMinSeen = true; domainMin = values }
      else { if (domainMaxSeen) throw new Error('DOMAIN_MAX may only appear once'); domainMaxSeen = true; domainMax = values }
      continue
    }
    if (size === null) throw new Error('LUT_3D_SIZE must appear before RGB rows')
    const values = line.split(/\s+/).map(Number)
    if (values.length !== 3 || values.some(value => !Number.isFinite(value) || Math.abs(value) > 16)) throw new Error(`invalid LUT RGB row at line ${lineNumber + 1}`)
    entries++
    if (size !== null && entries > size ** 3) throw new Error('LUT contains more RGB rows than declared')
  }
  if (size === null) throw new Error('LUT_3D_SIZE is missing')
  if (entries !== size ** 3) throw new Error(`LUT entry count mismatch: expected ${size ** 3}, got ${entries}`)
  if (domainMin.some((value, index) => value >= domainMax[index])) throw new Error('each DOMAIN_MIN value must be lower than DOMAIN_MAX')
  return { format: 'cube-3d', title, size, entries, domainMin, domainMax, interpolation: 'tetrahedral' }
}

function quoteFilterPath(value) {
  // FFmpeg filter-option escaping: quote the value, then escape backslash, quote and colon.
  const escaped = String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/:/g, '\\:')
  return `'${escaped}'`
}

function curveFilterValue(points) {
  return quoteFilterPath(points.map(point => `${round(point.x, 6)}/${round(point.y, 6)}`).join(' '))
}

/** Compile all preview/render grade operations from the same canonical parameters. */
export function compileColorGradeFilter(input, { lutPath = null } = {}) {
  const grade = normalizeColorGrade(input)
  const filters = []
  const warnings = []
  const inputCs = grade.inputColorSpace
  const outputCs = grade.outputColorSpace || 'bt709'
  const needsColorSpaceGuard = Boolean(inputCs && inputCs !== 'log-bypass' && inputCs !== outputCs)
  if (needsColorSpaceGuard) {
    if (inputCs === 'srgb' && outputCs === 'bt709') {
      filters.push('colorspace=all=bt709:iprimaries=bt709:itrc=iec61966-2-1:ispace=bt709:range=tv')
    } else if (inputCs === 'bt709' && outputCs === 'srgb') {
      filters.push('colorspace=all=bt709:trc=iec61966-2-1:range=pc')
    } else {
      const ffmpegInput = inputCs === 'srgb' ? 'bt709' : inputCs
      const ffmpegOutput = outputCs === 'srgb' ? 'bt709' : outputCs
      if (ffmpegInput !== ffmpegOutput) {
        filters.push(`colorspace=all=${ffmpegOutput}:iall=${ffmpegInput}:range=tv`)
        if (inputCs === 'bt2020' && outputCs !== 'bt2020') {
          warnings.push('bt2020 input converted with SDR colorspace matrix only; HDR10/PQ or HLG sources require explicit tone mapping.')
        }
      }
    }
  }
  if (grade.exposureEV !== 0) filters.push(`exposure=exposure=${grade.exposureEV}`)
  if (grade.curves) {
    const args = []
    for (const channel of CURVE_CHANNELS) if (grade.curves[channel]) args.push(`${channel}=${curveFilterValue(grade.curves[channel])}`)
    if (args.length) filters.push(`curves=${args.join(':')}`)
  }
  const hasBalance = grade.temperature !== 0 || grade.tint !== 0 || Boolean(grade.lift || grade.midtones || grade.gain)
  if (hasBalance) {
    // Apply WB with Lift/Gamma/Gain-aware weighting so blacks and speculars stay natural.
    const warm = grade.temperature / 100 * 0.32
    const magenta = grade.tint / 100 * 0.14
    const wbR = warm + magenta
    const wbG = -magenta * 1.6
    const wbB = -warm + magenta
    const rs = round(clamp(wbR * 0.65 + (grade.lift?.r ?? 0), -1, 1))
    const gs = round(clamp(wbG * 0.65 + (grade.lift?.g ?? 0), -1, 1))
    const bs = round(clamp(wbB * 0.65 + (grade.lift?.b ?? 0), -1, 1))
    const rm = round(clamp(wbR * 1.0 + (grade.midtones?.r ?? 0), -1, 1))
    const gm = round(clamp(wbG * 1.0 + (grade.midtones?.g ?? 0), -1, 1))
    const bm = round(clamp(wbB * 1.0 + (grade.midtones?.b ?? 0), -1, 1))
    const rh = round(clamp(wbR * 0.85 + (grade.gain?.r ?? 0), -1, 1))
    const gh = round(clamp(wbG * 0.85 + (grade.gain?.g ?? 0), -1, 1))
    const bh = round(clamp(wbB * 0.85 + (grade.gain?.b ?? 0), -1, 1))
    filters.push(`colorbalance=rs=${rs}:gs=${gs}:bs=${bs}:rm=${rm}:gm=${gm}:bm=${bm}:rh=${rh}:gh=${gh}:bh=${bh}:pl=1`)
  }
  if (grade.contrast !== 1 || grade.saturation !== 1 || grade.gamma !== 1) {
    filters.push(`eq=contrast=${grade.contrast}:saturation=${grade.saturation}:gamma=${grade.gamma}`)
  }
  const requiresLutPath = Boolean(grade.lut)
  if (lutPath) {
    const interpolation = grade.lut?.interpolation || 'tetrahedral'
    filters.push(`lut3d=file=${quoteFilterPath(lutPath)}:interp=${interpolation}`)
  }
  return {
    schemaVersion: COLOR_GRADE_SCHEMA_VERSION,
    grade,
    filters,
    filterGraph: filters.join(',') || 'null',
    requiresLutPath,
    complete: !requiresLutPath || Boolean(lutPath),
    ...(warnings.length ? { warnings } : {}),
    execution: 'ffmpeg-filtergraph-compiled-from-normalized-grade',
  }
}

/**
 * Conservative, read-only shot-match candidate. Always uses sampled luma and saturation;
 * optionally uses RGB channel medians (simple gray-world WB) and p10/p90 luma percentiles
 * (dynamic-range contrast) when supplied by the analyzer.
 */
export function suggestColorMatch(referenceAnalysis, targetAnalysis) {
  const reference = referenceAnalysis?.metrics || referenceAnalysis
  const target = targetAnalysis?.metrics || targetAnalysis
  const refLuma = Number(reference?.medianLuma)
  const targetLuma = Number(target?.medianLuma)
  const refSat = Number(reference?.meanSaturation)
  const targetSat = Number(target?.meanSaturation)
  if (![refLuma, targetLuma, refSat, targetSat].every(Number.isFinite)) throw new TypeError('reference and target analyses require medianLuma and meanSaturation')
  if (refLuma < 0 || refLuma > 255 || targetLuma < 0 || targetLuma > 255 || refSat < 0 || refSat > 255 || targetSat < 0 || targetSat > 255) throw new RangeError('analysis metrics are outside expected signalstats ranges')
  const exposureEV = round(clamp(Math.log2((refLuma + 1) / (targetLuma + 1)), -2, 2), 3)
  const saturation = round(clamp((refSat + 1) / (targetSat + 1), 0.5, 2), 3)

  const gradeInput = { exposureEV, saturation }
  const usedSignals = ['medianLuma', 'meanSaturation']

  // Optional gray-world RGB white balance from channel medians
  const refR = Number(reference?.medianR)
  const refG = Number(reference?.medianG)
  const refB = Number(reference?.medianB)
  const tgtR = Number(target?.medianR)
  const tgtG = Number(target?.medianG)
  const tgtB = Number(target?.medianB)
  const hasRgb = [refR, refG, refB, tgtR, tgtG, tgtB].every(v => Number.isFinite(v) && v >= 0 && v <= 255)
  if (hasRgb) {
    const refRb = Math.log2((refR + 1) / (refB + 1))
    const tgtRb = Math.log2((tgtR + 1) / (tgtB + 1))
    const refGm = Math.log2((refG + 1) / (((refR + refB) / 2) + 1))
    const tgtGm = Math.log2((tgtG + 1) / (((tgtR + tgtB) / 2) + 1))
    gradeInput.temperature = round(clamp((refRb - tgtRb) * 45, -40, 40), 2)
    gradeInput.tint = round(clamp((tgtGm - refGm) * 45, -25, 25), 2)
    usedSignals.push('rgb-gray-world-wb')
  }

  // Optional dynamic-range contrast from p10/p90 luma percentiles
  const refP10 = Number(reference?.p10Luma)
  const refP90 = Number(reference?.p90Luma)
  const tgtP10 = Number(target?.p10Luma)
  const tgtP90 = Number(target?.p90Luma)
  const hasPercentiles = [refP10, refP90, tgtP10, tgtP90].every(v => Number.isFinite(v) && v >= 0 && v <= 255)
    && refP90 > refP10 && tgtP90 > tgtP10
  if (hasPercentiles) {
    const refRange = refP90 - refP10
    const tgtRange = tgtP90 - tgtP10
    gradeInput.contrast = round(clamp(refRange / tgtRange, 0.75, 1.35), 3)
    usedSignals.push('percentile-contrast')
  }

  const grade = normalizeColorGrade(gradeInput)
  const refSamples = Number(referenceAnalysis?.sampleCount) || 0
  const targetSamples = Number(targetAnalysis?.sampleCount) || 0
  const sampleConfidence = clamp(Math.min(refSamples, targetSamples) / 30, 0, 1)
  const method = hasRgb || hasPercentiles
    ? `sampled-${usedSignals.join('-and-')}-heuristic`
    : 'sampled-median-luma-and-mean-saturation-heuristic'
  return {
    ok: true,
    grade,
    confidence: round(sampleConfidence, 2),
    reference: { medianLuma: refLuma, meanSaturation: refSat, sampleCount: refSamples },
    target: { medianLuma: targetLuma, meanSaturation: targetSat, sampleCount: targetSamples },
    method,
    requiresReview: true,
    disclaimer: hasRgb || hasPercentiles
      ? '这是基于采样亮度、饱和度以及可选 RGB 白平衡/分位反差的初始匹配建议，不做肤色语义或完整色域管理；请先预览并人工调整，不能视为自动调色验收。'
      : '这是基于采样亮度与饱和度的初始匹配建议，不做色域/白平衡/肤色语义分析；请先预览并人工调整，不能视为自动调色验收。',
  }
}
