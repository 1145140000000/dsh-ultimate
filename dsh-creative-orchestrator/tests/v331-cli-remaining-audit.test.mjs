import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const REPO_ROOT = resolve(ROOT, '..')
const CLI = resolve(ROOT, 'bin/dsh-studio.mjs')

function runCli(args) {
  try {
    const stdout = execFileSync(process.execPath, [CLI, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return { status: 0, stdout, stderr: '', message: '' }
  } catch (err) {
    return {
      status: err.status ?? 1,
      stdout: err.stdout?.toString?.() ?? '',
      stderr: err.stderr?.toString?.() ?? '',
      message: err.message ?? '',
    }
  }
}

test('v3.0.31 static audit: zero bare String(opts.*), Number(opts.*), or dead parseOptBool in dsh-studio.mjs', () => {
  const src = readFileSync(CLI, 'utf8')
  assert.doesNotMatch(src, /String\(opts\./)
  assert.doesNotMatch(src, /Number\(opts\./)
  assert.doesNotMatch(src, /\bparseOptBool\b/)
})

test('v3.0.31: plan, compose, audit, render, doctor, bootstrap, quick-mv reject invalid flags & numbers', () => {
  for (const args of [
    ['plan', '--duration', '0'],
    ['plan', '--bpm', '999'],
    ['plan', '--topic'],
    ['compose', '--width', '10'],
    ['compose', '--fps', '0'],
    ['compose', '--out'],
    ['audit', '--html'],
    ['audit', '--html', 'nonexistent.html', '--width', '100.5'],
    ['render', '--html', '--out', 'o.mp4'],
    ['render', '--html', 'a.html', '--out', '--parallel', '2'],
    ['doctor', '--mediaRoots'],
    ['bootstrap', '--libs'],
    ['quick-mv', '--out'],
    ['quick-mv', '--duration', 'abc'],
  ]) {
    const res = runCli(args)
    assert.notEqual(res.status, 0, `expected failure for ${args.join(' ')}`)
  }
})

test('v3.0.31: ae-script, blender-script, colab-notebook, workflow validate params and succeed on valid input', () => {
  for (const args of [
    ['colab-notebook', '--parallel', '0'],
    ['colab-notebook', '--parallel', '100'],
    ['colab-notebook', '--colabUrl'],
    ['ae-script', '--width', '10'],
    ['ae-script', '--fps', '500'],
    ['ae-script', '--duration', '0'],
    ['ae-script', '--compName'],
    ['blender-script', '--height', '99999'],
    ['blender-script', '--fps', 'abc'],
    ['blender-script', '--preset'],
    ['workflow', '--bpm', '10'],
    ['workflow', '--fstop', '0'],
    ['workflow', '--beatsPerCut', '0'],
    ['workflow', '--outDir'],
    ['workflow', '--hdri'],
    ['report-run', '--id', 'r1', '--presets'],
    ['report-run', '--id', 'r1', '--transitions'],
  ]) {
    const res = runCli(args)
    assert.notEqual(res.status, 0, `expected failure for ${args.join(' ')}`)
  }

  const colabOk = runCli(['colab-notebook', '--parallel', '4'])
  assert.equal(colabOk.status, 0, colabOk.stderr)

  const aeOk = runCli(['ae-script', '--width', '1920', '--height', '1080', '--fps', '30', '--duration', '6'])
  assert.equal(aeOk.status, 0, aeOk.stderr)
  assert.ok(JSON.parse(aeOk.stdout).aerender)

  const blOk = runCli(['blender-script', '--width', '1280', '--height', '720', '--fps', '30', '--duration', '4'])
  assert.equal(blOk.status, 0, blOk.stderr)
  assert.ok(blOk.stdout.trim().length > 0)
})

test('v3.0.31: dual HTML mirrors remain byte-identical with zero external CDN', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = readFileSync(resolve(REPO_ROOT, 'ui', name), 'utf8')
    const b = readFileSync(resolve(ROOT, 'ui', name), 'utf8')
    assert.equal(a, b, `${name} mirrors diverged`)
    assert.doesNotMatch(a, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com|cdnjs\.)/i, `${name} contains external CDN`)
  }
})
