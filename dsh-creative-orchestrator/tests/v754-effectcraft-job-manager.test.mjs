import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'

import {
  createEffectCraftJobManager,
} from '../lib/effectcraft-job-manager.js'

const tempRoot = fs.mkdtempSync(
  path.join(os.tmpdir(), 'dsh-effectcraft-v754-'),
)

const binaryPath = path.join(tempRoot, 'effectcraft-cli')
const workDir = path.join(tempRoot, 'jobs')

fs.mkdirSync(workDir, { recursive: true })
fs.writeFileSync(binaryPath, 'mock executable')

let passed = 0

function test(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed += 1
      console.log(`[PASS] ${name}`)
    })
}

function mockSpawn() {
  return (file, args, options) => {
    const child = new EventEmitter()
    child.stdout = new PassThrough()
    child.stderr = new PassThrough()
    child.pid = undefined
    child.kill = () => true

    queueMicrotask(() => {
      if (args[0] === 'script') {
        fs.writeFileSync(
          path.join(options.cwd, 'dsh-recipe.ecproj'),
          '{"mock":true}',
        )
      } else {
        const outputIndex = args.indexOf('--out')
        assert.notEqual(outputIndex, -1)

        const outputPath = args[outputIndex + 1]
        fs.writeFileSync(outputPath, Buffer.from('mock-mp4-output'))
      }

      child.emit('close', 0)
    })

    return child
  }
}

async function waitForTerminal(manager, jobId, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs

  while (Date.now() < deadline) {
    const status = manager.getStatus(jobId)

    if (
      status.ok &&
      ['SUCCEEDED', 'FAILED', 'CANCELLED', 'TIMED_OUT'].includes(status.state)
    ) {
      return status
    }

    await new Promise((resolve) => setTimeout(resolve, 5))
  }

  throw new Error(`job did not reach terminal state: ${jobId}`)
}

try {
  await test('thumbnail rejection does not leave job running', async () => {
    const manager = createEffectCraftJobManager({
      binaryPath,
      workDir,
      spawnFn: mockSpawn(),
      thumbnailFn: async () => {
        throw new Error('mock thumbnail failure')
      },
    })

    try {
      const submitted = manager.submit({
        category: 'text-animation',
        text: 'DSH',
      })

      assert.equal(submitted.ok, true)

      const status = await waitForTerminal(manager, submitted.jobId)

      assert.equal(status.state, 'SUCCEEDED')
      assert.ok(status.result)
      assert.equal(
        status.result.thumbnailError,
        'thumbnail-extraction-failed: mock thumbnail failure',
      )
      assert.ok(status.result.bytes > 0)
    } finally {
      manager.shutdown()
    }
  })

  await test('thumbnail processing cancellation stays cancelled', async () => {
    let releaseThumbnail

    const thumbnailPromise = new Promise((resolve) => {
      releaseThumbnail = resolve
    })

    const manager = createEffectCraftJobManager({
      binaryPath,
      workDir,
      spawnFn: mockSpawn(),
      thumbnailFn: () => thumbnailPromise,
    })

    try {
      const submitted = manager.submit({
        category: 'text-animation',
        text: 'DSH',
      })

      assert.equal(submitted.ok, true)

      const deadline = Date.now() + 3000
      let status

      while (Date.now() < deadline) {
        status = manager.getStatus(submitted.jobId)
        if (status.progress?.phase === 'validating-artifact') break
        await new Promise((resolve) => setTimeout(resolve, 5))
      }

      assert.equal(status.progress?.phase, 'validating-artifact')

      const cancelled = manager.cancel(submitted.jobId)
      assert.equal(cancelled.state, 'CANCELLED')

      releaseThumbnail({ ok: true, kind: 'mock' })

      await new Promise((resolve) => setTimeout(resolve, 10))

      const finalStatus = manager.getStatus(submitted.jobId)
      assert.equal(finalStatus.state, 'CANCELLED')
    } finally {
      manager.shutdown()
    }
  })

  await test('queued cancellation removes job from queue', async () => {
    let releaseFirst

    const firstGate = new Promise((resolve) => {
      releaseFirst = resolve
    })

    let spawnCount = 0

    const controlledSpawn = (file, args, options) => {
      spawnCount += 1

      const child = new EventEmitter()
      child.stdout = new PassThrough()
      child.stderr = new PassThrough()
      child.pid = undefined
      child.kill = () => true

      // Muse adaptation (GPT r88 warned): gate both CLI steps of first job, not only spawn #1.
      if (spawnCount <= 2) {
        firstGate.then(() => {
          if (args[0] === 'script') {
            fs.writeFileSync(
              path.join(options.cwd, 'dsh-recipe.ecproj'),
              '{"mock":true}',
            )
          } else {
            fs.writeFileSync(
              args[args.indexOf('--out') + 1],
              Buffer.from('mock-mp4-output'),
            )
          }
          child.emit('close', 0)
        })
      } else {
        queueMicrotask(() => child.emit('close', 0))
      }

      return child
    }

    const manager = createEffectCraftJobManager({
      binaryPath,
      workDir,
      spawnFn: controlledSpawn,
      thumbnailFn: async () => ({ ok: false, error: 'not-needed' }),
    })

    try {
      const first = manager.submit({ category: 'text-animation' })
      const second = manager.submit({ category: 'particles' })

      assert.equal(first.ok, true)
      assert.equal(second.ok, true)

      const cancelled = manager.cancel(second.jobId)
      assert.equal(cancelled.state, 'CANCELLED')

      releaseFirst()

      const firstStatus = await waitForTerminal(manager, first.jobId)
      const secondStatus = manager.getStatus(second.jobId)

      assert.equal(firstStatus.state, 'SUCCEEDED')
      assert.equal(secondStatus.state, 'CANCELLED')
      assert.equal(manager.capabilities().queueDepth, 0)
    } finally {
      releaseFirst()
      manager.shutdown()
    }
  })

  console.log(`v754-effectcraft-job-manager: ${passed}/${passed} passed`)
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true })
}
