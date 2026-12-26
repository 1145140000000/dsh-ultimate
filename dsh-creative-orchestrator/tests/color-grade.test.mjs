import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeColorGrade, parseCubeLut, compileColorGradeFilter, suggestColorMatch } from '../lib/color-grade.js'

const identityCube = `TITLE "Identity LUT"\nLUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1\n`

test('color grade normalizes bounded non-destructive parameters and rejects unsafe fields', () => {
  const grade = normalizeColorGrade({ exposureEV: 1.25, contrast: 1.1, saturation: 0.9, temperature: 18, tint: -4 })
  assert.equal(grade.schemaVersion, 1)
  assert.equal(grade.exposureEV, 1.25)
  assert.equal(grade.contrast, 1.1)
  assert.equal(grade.saturation, 0.9)
  assert.throws(() => normalizeColorGrade({ exposureEV: 9 }), /exposureEV/)
  assert.throws(() => normalizeColorGrade({ contrast: '1.2' }), /finite number/)
  assert.throws(() => normalizeColorGrade({ filter: 'movie=/tmp/evil' }), /unsupported color grade field/)
  assert.throws(() => normalizeColorGrade({ lut: { sha256: 'a'.repeat(64), size: 2, fileName: '../look.cube' } }), /basename/)
})

test('curves require bounded monotonic input coordinates and preserve channel intent', () => {
  const grade = normalizeColorGrade({ curves: { master: [{ x: 0, y: 0 }, { x: 0.5, y: 0.44 }, { x: 1, y: 1 }], red: [{ x: 0, y: 0.02 }, { x: 1, y: 1 }] } })
  assert.equal(grade.curves.master.length, 3)
  assert.equal(grade.curves.red[0].y, 0.02)
  assert.throws(() => normalizeColorGrade({ curves: { master: [{ x: 0.1, y: 0 }, { x: 1, y: 1 }] } }), /start at x=0/)
  assert.throws(() => normalizeColorGrade({ curves: { blue: [{ x: 0, y: 0 }, { x: 0.8, y: 0.5 }, { x: 0.7, y: 1 }, { x: 1, y: 1 }] } }), /strictly increasing/)
})

test('cube LUT parser validates 3D size, domain and exact RGB row count', () => {
  const parsed = parseCubeLut(identityCube)
  assert.deepEqual({ title: parsed.title, size: parsed.size, entries: parsed.entries }, { title: 'Identity LUT', size: 2, entries: 8 })
  assert.throws(() => parseCubeLut('LUT_3D_SIZE 2\n0 0 0\n'), /entry count mismatch/)
  assert.throws(() => parseCubeLut('LUT_1D_SIZE 16\n'), /1D LUTs are not supported/)
  assert.throws(() => parseCubeLut(identityCube.replace('1 1 1\n', '1 1 1\n1 1 1\n')), /more RGB rows/)
  assert.throws(() => parseCubeLut('0 0 0\nLUT_3D_SIZE 2\n'), /must appear before RGB rows/)
  assert.throws(() => parseCubeLut(identityCube.replace('LUT_3D_SIZE 2\n', 'DOMAIN_MIN 0 0 0\nDOMAIN_MIN 0 0 0\nLUT_3D_SIZE 2\n')), /may only appear once/)
})

test('filter compiler emits deterministic bounded FFmpeg filters and explicit LUT path requirement', () => {
  const grade = normalizeColorGrade({
    exposureEV: 0.5,
    contrast: 1.1,
    saturation: 1.2,
    temperature: 25,
    tint: -10,
    curves: { master: [{ x: 0, y: 0 }, { x: 0.5, y: 0.45 }, { x: 1, y: 1 }] },
    lut: { sha256: 'a'.repeat(64), size: 2, interpolation: 'tetrahedral' },
  })
  const incomplete = compileColorGradeFilter(grade)
  assert.equal(incomplete.complete, false)
  assert.equal(incomplete.requiresLutPath, true)
  const compiled = compileColorGradeFilter(grade, { lutPath: "/media/look's:film.cube" })
  assert.equal(compiled.complete, true)
  assert.match(compiled.filterGraph, /exposure=exposure=0.5/)
  assert.match(compiled.filterGraph, /curves=master=/)
  assert.match(compiled.filterGraph, /colorbalance=/)
  assert.match(compiled.filterGraph, /eq=contrast=1.1:saturation=1.2:gamma=1/)
  assert.match(compiled.filterGraph, /lut3d=file=/)
  assert.match(compiled.filterGraph, /\\'/)
  assert.match(compiled.filterGraph, /\\:/)
})

test('3-way lift/midtones/gain wheels weight WB cleanly and emit colorspace guard before LUT', () => {
  const grade = normalizeColorGrade({
    temperature: 40,
    lift: { r: -0.05, b: 0.08 },
    midtones: { g: 0.02 },
    gain: { r: 0.06, b: -0.04 },
    inputColorSpace: 'bt2020',
    outputColorSpace: 'bt709',
  })
  const compiled = compileColorGradeFilter(grade)
  assert.match(compiled.filterGraph, /^colorspace=all=bt709:iall=bt2020:range=tv,colorbalance=/)
  const cb = compiled.filterGraph.match(/colorbalance=([^,]+)/)[1]
  const pairs = Object.fromEntries(cb.split(':').map(part => part.split('=')))
  // Shadows, midtones, and highlights are now cleanly separated rather than identical
  assert.notEqual(pairs.rs, pairs.rm)
  assert.notEqual(pairs.rm, pairs.rh)
  assert.throws(() => normalizeColorGrade({ lift: { r: 2 } }), /lift\.r/)
  assert.throws(() => normalizeColorGrade({ inputColorSpace: 'acescg' }), /unsupported inputColorSpace/)
})

test('shot match suggestion is read-only, bounded and carries a human-review warning', () => {
  const result = suggestColorMatch(
    { sampleCount: 60, metrics: { medianLuma: 120, meanSaturation: 48 } },
    { sampleCount: 50, metrics: { medianLuma: 60, meanSaturation: 30 } },
  )
  assert.equal(result.ok, true)
  assert.ok(result.grade.exposureEV > 0)
  assert.ok(result.grade.saturation > 1)
  assert.equal(result.requiresReview, true)
  assert.match(result.disclaimer, /人工调整/)
})

test('shot match suggestion incorporates optional RGB gray-world WB and p10/p90 contrast', () => {
  const result = suggestColorMatch(
    { sampleCount: 40, metrics: { medianLuma: 120, meanSaturation: 50, medianR: 138, medianG: 118, medianB: 96, p10Luma: 30, p90Luma: 210 } },
    { sampleCount: 40, metrics: { medianLuma: 120, meanSaturation: 50, medianR: 100, medianG: 122, medianB: 136, p10Luma: 60, p90Luma: 180 } },
  )
  assert.ok(result.grade.temperature > 0)
  assert.ok(result.grade.tint > 0)
  assert.ok(result.grade.contrast > 1)
  assert.match(result.method, /rgb-gray-world-wb/)
  assert.match(result.method, /percentile-contrast/)
})

test('sRGB transfer guard uses iec61966-2-1 and bt2020 emits explicit HDR tonemap warning', () => {
  const srgb = compileColorGradeFilter({ inputColorSpace: 'srgb', outputColorSpace: 'bt709' })
  assert.match(srgb.filterGraph, /itrc=iec61966-2-1/)
  assert.equal(srgb.warnings, undefined)

  const bt2020 = compileColorGradeFilter({ inputColorSpace: 'bt2020', outputColorSpace: 'bt709' })
  assert.match(bt2020.filterGraph, /iall=bt2020/)
  assert.ok(Array.isArray(bt2020.warnings) && bt2020.warnings.length === 1)
  assert.match(bt2020.warnings[0], /tone mapping/i)
})
