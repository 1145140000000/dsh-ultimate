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

test('v3.0.30: inspect-frame rejects missing --frame/--input, boolean flag values, and null bytes', () => {
  const missing = runCli(['inspect-frame'])
  assert.notEqual(missing.status, 0)
  assert.match(missing.stderr + missing.stdout, /missing required option --input/i)

  const boolFlag = runCli(['inspect-frame', '--frame', '--out', 'x.json'])
  assert.notEqual(boolFlag.status, 0)
  assert.match(boolFlag.stderr + boolFlag.stdout, /option --frame requires a value/i)

  // Node's execFileSync itself rejects null bytes in argv before spawning
  const nullByte = runCli(['inspect-frame', '--frame', 'a\0b.png'])
  assert.notEqual(nullByte.status, 0)
  assert.match(nullByte.stderr + nullByte.stdout + nullByte.message, /null byte/i)
})

test('v3.0.30: edit rejects out-of-range/non-numeric bpm, width, height, fps and boolean --out', () => {
  for (const args of [
    ['edit', '--clips', 'a.mp4', '--bpm', '10', '--dryRun'],
    ['edit', '--clips', 'a.mp4', '--bpm', '999', '--dryRun'],
    ['edit', '--clips', 'a.mp4', '--bpm', 'abc', '--dryRun'],
    ['edit', '--clips', 'a.mp4', '--width', '-1', '--dryRun'],
    ['edit', '--clips', 'a.mp4', '--width', '10', '--dryRun'],
    ['edit', '--clips', 'a.mp4', '--width', '99999', '--dryRun'],
    ['edit', '--clips', 'a.mp4', '--width', '100.5', '--dryRun'],
    ['edit', '--clips', 'a.mp4', '--height', '10', '--dryRun'],
    ['edit', '--clips', 'a.mp4', '--fps', '0', '--dryRun'],
    ['edit', '--clips', 'a.mp4', '--fps', '500', '--dryRun'],
    ['edit', '--clips', 'a.mp4', '--out', '--dryRun'],
    ['edit', '--clips', 'a\0b.mp4', '--dryRun'],
  ]) {
    const res = runCli(args)
    assert.notEqual(res.status, 0, `expected failure for ${args.join(' ')}`)
  }
})

test('v3.0.30: ae-edit validates numeric bounds & boolean flags and succeeds on valid input', () => {
  for (const args of [
    ['ae-edit', '--clips', 'a.mp4', '--bpm', '10'],
    ['ae-edit', '--clips', 'a.mp4', '--width', '100.5'],
    ['ae-edit', '--clips', 'a.mp4', '--height', '99999'],
    ['ae-edit', '--clips', 'a.mp4', '--fps', '0'],
    ['ae-edit', '--clips', 'a.mp4', '--compName'],
  ]) {
    const res = runCli(args)
    assert.notEqual(res.status, 0, `expected failure for ${args.join(' ')}`)
  }

  const ok = runCli(['ae-edit', '--clips', 'a.mp4', '--bpm', '120'])
  assert.equal(ok.status, 0, ok.stderr)
  const parsed = JSON.parse(ok.stdout)
  assert.ok(parsed.aerender)
})

test('v3.0.30: mcp-config validates aePort & parallel and succeeds on valid input', () => {
  for (const args of [
    ['mcp-config', '--aePort', '0'],
    ['mcp-config', '--aePort', '70000'],
    ['mcp-config', '--aePort', 'abc'],
    ['mcp-config', '--parallel', '0'],
    ['mcp-config', '--parallel', '100'],
  ]) {
    const res = runCli(args)
    assert.notEqual(res.status, 0, `expected failure for ${args.join(' ')}`)
  }

  const ok = runCli(['mcp-config', '--aePort', '8765', '--parallel', '4'])
  assert.equal(ok.status, 0, ok.stderr)
  assert.ok(ok.stdout.trim().length > 0)
})

test('v3.0.30: report-run rejects boolean --topic and --out', () => {
  const t = runCli(['report-run', '--id', 'r1', '--topic'])
  assert.notEqual(t.status, 0)
  assert.match(t.stderr + t.stdout, /option --topic requires a value/i)

  const o = runCli(['report-run', '--id', 'r1', '--out'])
  assert.notEqual(o.status, 0)
  assert.match(o.stderr + o.stdout, /option --out requires a value/i)
})

test('v3.0.30: dual HTML mirrors remain byte-identical with zero external CDN', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = readFileSync(resolve(REPO_ROOT, 'ui', name), 'utf8')
    const b = readFileSync(resolve(ROOT, 'ui', name), 'utf8')
    assert.equal(a, b, `${name} mirrors diverged`)
    assert.doesNotMatch(a, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com|cdnjs\.)/i, `${name} contains external CDN`)
  }
})
