import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildAeExtendScript,
  buildAeEditTimelineScript,
  buildAeMultiCompRenderQueueSnippet,
  buildAeRenderCommand,
} from '../lib/ae-extendscript.js'
import {
  buildBlenderPythonScript,
  buildOrbitCameraRigBlock,
  buildBlenderInstancedScatterBlock,
  buildDofFocusPullBlock,
  buildBeveledPrimitiveBlock,
  buildPbrMaterialBlock,
} from '../lib/blender-renderer.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const REPO_ROOT = resolve(ROOT, '..')

function assertValidPythonAst(pyCode, label) {
  execFileSync('python3', ['-c', 'import ast, sys; ast.parse(sys.stdin.read())'], {
    input: pyCode,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  assert.doesNotMatch(pyCode, /\b(Infinity|NaN)\b/, `${label} leaked Infinity/NaN into Python`)
}

test('v3.0.32: ae-extendscript escapes malicious strings, fixes #000000 hex bug, and avoids double-escaping', () => {
  const nasty = 'He said "hi" \\ line1\nline2\r\u2028\u2029\0); process.exit(1);//'
  const res = buildAeExtendScript({
    compName: nasty,
    title: nasty,
    subtitle: nasty,
    bgColor: '#000000',
    accentColor: '#00ff00',
    width: Infinity,
    height: -50,
    fps: NaN,
    durationSec: Infinity,
    footagePaths: [nasty],
    outputPath: nasty,
  })
  assert.doesNotThrow(() => new vm.Script(res.jsx))
  assert.match(res.jsx, /comp\.bgColor = \[0\.0000, 0\.0000, 0\.0000\]/)
  assert.match(res.jsx, /sd\.fillColor = \[0\.0000, 1\.0000, 0\.0000\]/)
  assert.doesNotMatch(res.jsx, /\b(Infinity|NaN)\b/)

  const edit = buildAeEditTimelineScript({
    compName: nasty,
    clips: [{ path: nasty, durationSec: 2 }],
    audioPath: nasty,
    outputPath: nasty,
    width: NaN,
    height: Infinity,
    bpm: Infinity,
  })
  assert.doesNotThrow(() => new vm.Script(edit.jsx))
  assert.doesNotMatch(edit.jsx, /\b(Infinity|NaN)\b/)

  const mq = buildAeMultiCompRenderQueueSnippet([{ name: 'My "Hero"', outputPath: '../escape/My "Hero".mov' }])
  assert.doesNotThrow(() => new vm.Script(mq.jsx))
  assert.equal(mq.entries[0].name, 'My "Hero"')
  assert.equal(mq.entries[0].outputPath, 'escape/My "Hero".mov')

  const cmd = buildAeRenderCommand({ compName: 'Comp "A"' })
  assert.match(cmd.command, /"Comp \\"A\\""/)
})

test('v3.0.32: blender-renderer generates valid Python AST with pyLit (no JS true/false/null) & #000000 fix', () => {
  const nasty = 'Hero "Title" \\ \n\'\'\'"""\u2028\u2029\0'
  const res = buildBlenderPythonScript({
    preset: 'kinetic-3d-title',
    title: nasty,
    subtitle: nasty,
    cutoutImagePath: nasty,
    accentColor: '#000000',
    worldStrength: Infinity,
    fogDensity: Infinity,
    volumetricFog: true,
    importGlbPaths: ['a.glb', null],
    pbrMaterials: [{ name: nasty, doubleSided: true, hidden: false, note: null }],
    vdbVolumes: [{ name: 'smoke', path: 'x.vdb', active: true, empty: null }],
  })
  assertValidPythonAst(res.code, 'buildBlenderPythonScript')
  assert.match(res.code, /\(0\.000, 0\.000, 0\.000, 1\.0\)/)
  assert.match(res.code, /_import_glbs = \["a\.glb", None\]/)
  assert.match(res.code, /"doubleSided": True/)
  assert.match(res.code, /"hidden": False/)
  assert.match(res.code, /"note": None/)

  assertValidPythonAst(buildOrbitCameraRigBlock({ radius: Infinity, totalFrames: Infinity }), 'orbit')
  assertValidPythonAst(buildBlenderInstancedScatterBlock({ spreadRadius: Infinity, minScale: Infinity, maxScale: Infinity }), 'scatter')
  assertValidPythonAst(buildDofFocusPullBlock({ startFocusDist: Infinity, endFocusDist: Infinity, startFrame: Infinity, endFrame: Infinity }), 'dof')
  assertValidPythonAst(buildBeveledPrimitiveBlock({ scale: [Infinity, -1, NaN] }), 'bevel')

  const mat = buildPbrMaterialBlock({ baseColor: [0.2, 0.4, 0.6, 0.0], metallic: 0.5, roughness: 0.3 })
  assertValidPythonAst(mat, 'pbrMaterial')
  assert.match(mat, /\(0\.2, 0\.4, 0\.6, 0\)/)
})

test('v3.0.32: dual HTML mirrors remain byte-identical with zero external CDN', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = readFileSync(resolve(REPO_ROOT, 'ui', name), 'utf8')
    const b = readFileSync(resolve(ROOT, 'ui', name), 'utf8')
    assert.equal(a, b, `${name} mirrors diverged`)
    assert.doesNotMatch(a, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com|cdnjs\.)/i, `${name} contains external CDN`)
  }
})
