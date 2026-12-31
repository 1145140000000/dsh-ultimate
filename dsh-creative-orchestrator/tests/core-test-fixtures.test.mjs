import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import {
  cleanupDir,
  createTempDir,
  readJsonFile,
  withTempDir,
  writeJsonFile,
  writeTextFile,
} from './helpers/test-fixtures.mjs'

test('createTempDir and cleanupDir manage temporary directories cleanly', () => {
  const dir = createTempDir('dsh-helper-test-')
  assert.equal(existsSync(dir), true)
  cleanupDir(dir)
  assert.equal(existsSync(dir), false)
  // Idempotent on already-removed or empty input
  cleanupDir(dir)
  cleanupDir('')
  assert.equal(existsSync(dir), false)
})

test('withTempDir cleans up after synchronous success and thrown errors', () => {
  let captured = ''
  const value = withTempDir('dsh-helper-sync-', (dir) => {
    captured = dir
    assert.equal(existsSync(dir), true)
    return 42
  })
  assert.equal(value, 42)
  assert.equal(existsSync(captured), false)

  let errDir = ''
  assert.throws(() => {
    withTempDir('dsh-helper-err-', (dir) => {
      errDir = dir
      throw new Error('boom')
    })
  }, /boom/)
  assert.equal(existsSync(errDir), false)
})

test('withTempDir cleans up after asynchronous callbacks', async () => {
  let captured = ''
  const out = await withTempDir('dsh-helper-async-', async (dir) => {
    captured = dir
    await Promise.resolve()
    assert.equal(existsSync(dir), true)
    return 'ok'
  })
  assert.equal(out, 'ok')
  assert.equal(existsSync(captured), false)
})

test('writeJsonFile, readJsonFile, and writeTextFile create parent directories and preserve content', () => {
  withTempDir('dsh-helper-io-', (dir) => {
    const jsonPath = join(dir, 'nested', 'data.json')
    const payload = { ok: true, items: [1, 2, 3] }
    writeJsonFile(jsonPath, payload)
    assert.deepEqual(readJsonFile(jsonPath), payload)

    const txtPath = join(dir, 'sub', 'note.txt')
    writeTextFile(txtPath, 'hello-fixture\n')
    assert.equal(readFileSync(txtPath, 'utf8'), 'hello-fixture\n')
  })
})
