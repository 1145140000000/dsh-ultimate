// dsh-creative-orchestrator/scripts/run-test-shards.mjs
import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const packageDir = resolve(scriptDir, '..')
const testDir = resolve(packageDir, 'tests')

const SHARD_COUNT = Number.parseInt(process.env.DSH_TEST_SHARDS || '2', 10)
const TEST_CONCURRENCY = Number.parseInt(process.env.DSH_TEST_CONCURRENCY || '1', 10)
const SHARD_TIMEOUT_MS = Number.parseInt(
  process.env.DSH_TEST_SHARD_TIMEOUT_MS || '7200000',
  10,
)

if (!Number.isInteger(SHARD_COUNT) || SHARD_COUNT < 1 || SHARD_COUNT > 16) {
  throw new Error('DSH_TEST_SHARDS must be an integer from 1 to 16')
}
if (!Number.isInteger(TEST_CONCURRENCY) || TEST_CONCURRENCY < 1 || TEST_CONCURRENCY > 16) {
  throw new Error('DSH_TEST_CONCURRENCY must be an integer from 1 to 16')
}
if (!Number.isInteger(SHARD_TIMEOUT_MS) || SHARD_TIMEOUT_MS < 1000) {
  throw new Error('DSH_TEST_SHARD_TIMEOUT_MS must be at least 1000')
}

const files = (await readdir(testDir))
  .filter((name) => name.endsWith('.test.mjs'))
  .sort()

if (files.length === 0) {
  throw new Error(`No test files found in ${testDir}`)
}

const shards = Array.from({ length: Math.min(SHARD_COUNT, files.length) }, () => [])
files.forEach((file, index) => shards[index % shards.length].push(resolve(testDir, file)))
assert.equal(shards.flat().length, files.length)
assert.equal(new Set(shards.flat()).size, files.length)

const runShard = (index, shardFiles) => new Promise((resolveResult) => {
  const args = [
    '--loader', '../tests/helpers/mock-schemastery-loader.mjs',
    '--test',
    `--test-concurrency=${TEST_CONCURRENCY}`,
    '--test-reporter=spec',
    '--test-reporter-destination=stdout',
    '--test-reporter=../scripts/test-file-reporter.mjs',
    '--test-reporter-destination=stderr',
    ...shardFiles,
  ]

  console.log(`[orchestrator-tests] START shard=${index + 1}/${shards.length} files=${shardFiles.length}`)

  const child = spawn(process.execPath, args, {
    cwd: packageDir,
    env: {
      ...process.env,
      DSH_TEST_EXPECTED_FILES: String(shardFiles.length),
    },
    stdio: 'inherit',
    windowsHide: true,
  })

  let settled = false
  let timedOut = false

  const finish = (result) => {
    if (settled) return
    settled = true
    clearTimeout(timeout)
    resolveResult({
      shard: index + 1,
      files: shardFiles.length,
      ...result,
    })
  }

  const timeout = setTimeout(() => {
    timedOut = true
    console.error(
      `[orchestrator-tests] TIMEOUT shard=${index + 1} `
      + `timeoutMs=${SHARD_TIMEOUT_MS} action=SIGTERM`,
    )
    child.kill('SIGTERM')
    const killTimer = setTimeout(() => {
      console.error(
        `[orchestrator-tests] TIMEOUT shard=${index + 1} action=SIGKILL`,
      )
      child.kill('SIGKILL')
    }, 15_000)
    killTimer.unref()
  }, SHARD_TIMEOUT_MS)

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

console.log(`[orchestrator-tests] files=${files.length} shards=${shards.length} concurrencyPerShard=${TEST_CONCURRENCY}`)
const results = await Promise.all(shards.map((filesInShard, index) => runShard(index, filesInShard)))

for (const result of results) {
  console.log(
    `[orchestrator-tests] shard=${result.shard} status=${result.status} files=${result.files} code=${result.code}`,
  )
}

const failed = results.filter((result) => result.status !== 'passed')
console.log(
  `[orchestrator-tests] FINAL status=${failed.length ? 'failed' : 'passed'} `
  + `passedShards=${results.length - failed.length} failedShards=${failed.length}`,
)

if (failed.length) process.exitCode = 1
