import { apply } from '../index.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const CLI_PATH = new URL('../bin/dsh-studio.mjs', import.meta.url).pathname

test('dsh-studio CLI: capabilities, plan, compose, and audit execute cleanly', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-cli-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const caps = await execFileAsync('node', [CLI_PATH, 'capabilities'])
  const capsJson = JSON.parse(caps.stdout)
  assert.equal(capsJson.ok, true)
  assert.equal(capsJson.cli, 'dsh-studio')
  assert.ok(Array.isArray(capsJson.hardwareEncoders))

  const plan = await execFileAsync('node', [CLI_PATH, 'plan', '--topic', 'CLI TEST', '--duration', '8'])
  const planJson = JSON.parse(plan.stdout)
  assert.equal(planJson.ok, true)
  assert.ok(planJson.microShots.shotCount >= 6)

  const htmlOut = join(dir, 'scene.html')
  const comp = await execFileAsync('node', [CLI_PATH, 'compose', '--mode', 'sequence', '--out', htmlOut])
  const compJson = JSON.parse(comp.stdout)
  assert.equal(compJson.ok, true)
  assert.ok((await readFile(htmlOut, 'utf8')).includes('window.renderFrame'))

  let audStdout = ''
  let audExit = 0
  try {
    const aud = await execFileAsync('node', [CLI_PATH, 'audit', '--html', htmlOut])
    audStdout = aud.stdout
  } catch (err) {
    audExit = err.code
    audStdout = err.stdout
  }
  const audJson = JSON.parse(audStdout)
  assert.equal(audJson.ok, true)
  assert.ok(audExit === 0 || (audExit === 2 && audJson.auditDepth === 'structural-only'))

  const qOut = join(dir, 'q.mp4')
  const qmv = await execFileAsync('node', [CLI_PATH, 'quick-mv', '--topic', 'QUICK MV', '--duration', '6', '--out', qOut, '--dryRun'])
  const qJson = JSON.parse(qmv.stdout)
  assert.ok(qJson.ok === true || qJson.stage === 'audit')
  assert.ok(qJson.audit?.passed === true || qJson.audit?.auditDepth === 'structural-only')

  const dr = join(dir, 'dr')
  const qmv2 = await execFileAsync('node', [CLI_PATH, 'quick-mv', '--topic', 'WEBUI SYNC', '--duration', '6', '--out', qOut, '--dataRoot', dr, '--dryRun'])
  const qJson2 = JSON.parse(qmv2.stdout)
  assert.ok(qJson2.ok === true || qJson2.stage === 'audit')
  const runs = JSON.parse(await readFile(join(dr, 'cli-runs.json'), 'utf8'))
  assert.equal(runs[0].command, 'quick-mv')
  assert.ok(typeof runs[0].status === 'string' && runs[0].status.length > 0)

  const outPlugin = apply({}, { dataRoot: dr, enableWebUI: false, pipelineMode: 'studio', toolSurface: 'full' })
  try {
    const cliTool = outPlugin.tools.find(x => x.name === 'creative_studio_cli')
    const cliRes = await cliTool.execute({ command: 'plan', args: ['--topic', 'PLUGIN_CLI', '--duration', '6'] })
    assert.equal(cliRes.ok, true)
    assert.ok(cliRes.microShots.shotCount >= 6)
  } finally {
    await outPlugin.dispose()
  }
})
