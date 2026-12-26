import test from 'node:test'
import assert from 'node:assert/strict'
import { runProcess } from '../lib/process-supervisor.js'

test('runs child processes without a shell and returns bounded output', async () => {
  const result = await runProcess(process.execPath, ['-e', 'process.stdout.write("safe-run")'])
  assert.equal(result.exitCode, 0); assert.equal(result.stdout, 'safe-run')
})

test('rejects non-zero exit and records confirmed process termination', async () => {
  await assert.rejects(runProcess(process.execPath, ['-e', 'process.exit(7)']), error => error.code === 'PROCESS_EXIT_NONZERO' && error.terminationConfirmed === true)
})

test('timeout terminates the child and confirms its close event', async () => {
  await assert.rejects(runProcess(process.execPath, ['-e', 'setTimeout(()=>{}, 10000)'], { timeoutMs: 30, terminationGraceMs: 300 }), error => error.code === 'PROCESS_TIMEOUT' && error.terminationConfirmed === true)
})

test('does not inherit arbitrary environment secrets', async () => {
  process.env.DSH_TEST_SECRET = 'must-not-leak'
  try {
    const result = await runProcess(process.execPath, ['-e', 'process.stdout.write(process.env.DSH_TEST_SECRET || "absent")'])
    assert.equal(result.stdout, 'absent')
  } finally { delete process.env.DSH_TEST_SECRET }
})

test('escalates to SIGKILL when a child ignores SIGTERM', async () => {
  await assert.rejects(runProcess(process.execPath, ['-e', 'process.on("SIGTERM",()=>{});setTimeout(()=>{},10000)'], { timeoutMs: 1000, terminationGraceMs: 100 }), error => error.code === 'PROCESS_TIMEOUT' && error.terminationConfirmed === true && error.signal === 'SIGKILL')
})

test('bounds captured stdout and marks truncation', async () => {
  const result = await runProcess(process.execPath, ['-e', 'process.stdout.write("x".repeat(10000))'], { maxOutputBytes: 1024 })
  assert.ok(Buffer.byteLength(result.stdout) <= 1024); assert.equal(result.stdoutTruncated, true)
})
