// scripts/run-test-suites.mjs
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT_TIMEOUT_MS = 180_000
const ORCHESTRATOR_TIMEOUT_MS = 7_800_000
const AIPJ_TIMEOUT_MS = 300_000

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'

function run(name, command, args, cwd, timeoutMs) {
  return new Promise((resolveResult) => {
    console.log(`\n[test-suites] START ${name}`)

    const child = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      windowsHide: true,
    })

    let settled = false
    let timedOut = false

    const finish = (result) => {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      resolveResult({ name, ...result })
    }

    const timeout = setTimeout(() => {
      timedOut = true
      console.error(
        `[test-suites] TIMEOUT ${name} timeoutMs=${timeoutMs} action=SIGTERM`,
      )
      child.kill('SIGTERM')
      const killTimer = setTimeout(() => {
        console.error(`[test-suites] TIMEOUT ${name} action=SIGKILL`)
        child.kill('SIGKILL')
      }, 15_000)
      killTimer.unref()
    }, timeoutMs)

    child.once('error', (err) => {
      finish({ status: 'failed', code: 1, error: err.message })
    })

    child.once('close', (code, signal) => {
      if (timedOut) {
        finish({ status: 'timed_out', code: code ?? 1, signal })
      } else if (code === 0) {
        finish({ status: 'passed', code: 0 })
      } else {
        finish({ status: 'failed', code: code ?? 1, signal })
      }
    })
  })
}

const root = process.cwd()
const orchestratorDir = resolve(root, 'dsh-creative-orchestrator')
const aipjDir = resolve(root, 'dsh-aipj-preset')

const results = []

// Root suite: use the existing host-sim script; do not call npm test recursively.
results.push(await run(
  'root',
  npmCommand,
  ['run', 'test:host-sim'],
  root,
  ROOT_TIMEOUT_MS,
))

// Always run orchestrator, even if root failed.
results.push(await run(
  'orchestrator',
  process.execPath,
  ['scripts/run-test-shards.mjs'],
  orchestratorDir,
  ORCHESTRATOR_TIMEOUT_MS,
))

// Preserve the optional aipj branch. No changes to aipj implementation.
if (existsSync(resolve(aipjDir, 'package.json'))) {
  results.push(await run(
    'aipj-optional',
    npmCommand,
    ['test'],
    aipjDir,
    AIPJ_TIMEOUT_MS,
  ))
} else {
  results.push({ name: 'aipj-optional', status: 'not_present', code: 0 })
  console.log('[test-suites] aipj-optional: not_present')
}

for (const result of results) {
  console.log(
    `[test-suites] ${result.name}: ${result.status}`
    + (result.code === undefined ? '' : ` exit=${result.code}`),
  )
}

const failed = results.filter(
  (result) => result.status !== 'passed' && result.status !== 'not_present',
)

console.log(
  `[test-suites] FINAL status=${failed.length ? 'failed' : 'passed'} `
  + `suites=${results.length} failed=${failed.length}`,
)

if (failed.length) process.exitCode = 1
