import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildCameraChoreographyRig,
  buildPyAepScript,
  composeSpatial3dWorkflowHtml,
  runFull3dProductionWorkflow,
} from '../lib/full-3d-workflow.js'
import {
  buildBeatCutEditPlan,
  executePostEdit,
} from '../lib/post-editor.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const REPO_ROOT = resolve(ROOT, '..')

test('v3.0.33: full-3d-workflow guards infinite rig loops, py-aep AST, XSS cutoutDataUri, and null-byte outputDir', async () => {
  const rig = buildCameraChoreographyRig({ durationSec: Infinity, fps: Infinity, beatsPerCut: Infinity })
  assert.ok(rig.totalFrames >= 1 && rig.totalFrames <= 36000)
  assert.ok(Number.isFinite(rig.cutIntervalSec))

  const nasty = 'x" \'\n\u2028\u2029\0</script><script>alert(1)</script>'
  const py = buildPyAepScript({
    compName: nasty,
    title: nasty,
    outputAep: nasty,
    projectionPath: nasty,
    width: NaN,
    height: Infinity,
    fps: NaN,
    durationSec: Infinity,
  })
  execFileSync('python3', ['-c', 'import ast, sys; ast.parse(sys.stdin.read())'], {
    input: py,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  assert.doesNotMatch(py, /\b(Infinity|NaN)\b/)

  const html = composeSpatial3dWorkflowHtml({
    title: nasty,
    subtitle: "it's safe",
    cutoutDataUri: '" onerror="alert(1)"',
  })
  assert.doesNotMatch(html, /onerror="alert\(1\)"/)
  assert.match(html, /it&#39;s safe/)
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)]
  for (const m of scripts) {
    assert.doesNotThrow(() => new vm.Script(m[1]))
  }

  await assert.rejects(
    () => runFull3dProductionWorkflow({ outputDir: '/tmp/bad\0dir' }),
    /null bytes/i
  )
})

test('v3.0.33: post-editor clamps Infinity/NaN cut params and blocks null-byte & symlink outputPath escapes', async () => {
  const plan = buildBeatCutEditPlan({
    clips: [{ path: 'a.mp4', startSec: Infinity, durationSec: Infinity }],
    bpm: NaN,
    beatsPerCut: Infinity,
  })
  assert.equal(plan.ok, true)
  assert.equal(plan.bpm, 128)
  assert.doesNotMatch(plan.filterComplex, /\b(Infinity|NaN)\b/)
  assert.ok(Number.isFinite(plan.estimatedDurationSec))

  const base = mkdtempSync(join(tmpdir(), 'dsh-v333-'))
  const allowed = join(base, 'allowed')
  const outside = join(base, 'outside')
  const fs = await import('node:fs')
  fs.mkdirSync(allowed, { recursive: true })
  fs.mkdirSync(outside, { recursive: true })
  const clip = join(allowed, 'a.mp4')
  writeFileSync(clip, 'dummy')
  const realPlan = buildBeatCutEditPlan({ clips: [{ path: clip, durationSec: 1 }] })

  try {
    await assert.rejects(
      () => executePostEdit({ plan: realPlan, outputPath: join(allowed, 'bad\0.mp4'), allowedRoots: [allowed] }),
      /null bytes/i
    )
    const linkOut = join(allowed, 'link.mp4')
    symlinkSync(join(outside, 'target.mp4'), linkOut)
    await assert.rejects(
      () => executePostEdit({ plan: realPlan, outputPath: linkOut, allowedRoots: [allowed] }),
      /symbolic link/i
    )
    const linkDir = join(allowed, 'escape_dir')
    symlinkSync(outside, linkDir)
    await assert.rejects(
      () => executePostEdit({ plan: realPlan, outputPath: join(linkDir, 'out.mp4'), allowedRoots: [allowed] }),
      /parent escapes allowedRoots/i
    )
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('v3.0.33: dual HTML mirrors remain byte-identical with zero external CDN', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = readFileSync(resolve(REPO_ROOT, 'ui', name), 'utf8')
    const b = readFileSync(resolve(ROOT, 'ui', name), 'utf8')
    assert.equal(a, b, `${name} mirrors diverged`)
    assert.doesNotMatch(a, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com|cdnjs\.)/i, `${name} contains external CDN`)
  }
})
