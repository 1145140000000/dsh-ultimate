import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r81-'))
const artifact = path.join(tmp, 'output.mp4')
fs.writeFileSync(artifact, Buffer.from([0, 1, 2, 3, 4]))

function fakeJobs(state) {
  return {
    capabilities: () => ({ available: true }),
    submit: () => ({ ok: true, jobId: 'ec-r81', state: 'QUEUED' }),
    getStatus: (jobId) => ({ ok: true, jobId, state, result: state === 'SUCCEEDED' ? { artifactPath: artifact, format: 'mp4' } : null }),
    getResult: () => ({ ok: state === 'SUCCEEDED', state }),
    list: () => [],
  }
}

await t('resultFile: succeeded job resolves artifact metadata', async () => {
  const adapter = createPanelExecutionAdapter({ effectcraftJobs: fakeJobs('SUCCEEDED'), dataRoot: tmp })
  const r = adapter.resultFile('ec-r81')
  assert.equal(r.ok, true)
  assert.equal(r.fileName, 'output.mp4')
  assert.equal(r.bytes, 5)
  assert.equal(r.contentType, 'video/mp4')
})

await t('resultFile: unfinished job is loud not-ready', async () => {
  const adapter = createPanelExecutionAdapter({ effectcraftJobs: fakeJobs('RUNNING'), dataRoot: tmp })
  const r = adapter.resultFile('ec-r81')
  assert.equal(r.ok, false)
  assert.match(r.error, /result-not-ready/)
})

await t('resultFile: missing artifact file reported, not fabricated', async () => {
  const jobs = fakeJobs('SUCCEEDED')
  jobs.getStatus = (jobId) => ({ ok: true, jobId, state: 'SUCCEEDED', result: { artifactPath: path.join(tmp, 'gone.mp4') } })
  const adapter = createPanelExecutionAdapter({ effectcraftJobs: jobs, dataRoot: tmp })
  const r = adapter.resultFile('ec-r81')
  assert.equal(r.ok, false)
  assert.match(r.error, /result-read-failed/)
})

await t('form-values clear (reset backend) roundtrip', async () => {
  const adapter = createPanelExecutionAdapter({ dataRoot: tmp })
  adapter.formValues('set', 'cloudCoverPanel', { coverage: 0.7 })
  assert.deepEqual(adapter.formValues('get', 'cloudCoverPanel').values, { coverage: 0.7 })
  assert.equal(adapter.formValues('clear', 'cloudCoverPanel').ok, true)
  assert.equal(adapter.formValues('get', 'cloudCoverPanel').values, null)
})

await t('webui: download/open routes stream with disposition', async () => {
  assert.match(server, /endsWith\('\/download'\)/)
  assert.match(server, /content-disposition/)
  assert.match(server, /createReadStream\(file\.path\)\.pipe\(res\)/)
})

await t('dashboard: download/open links + reset button, mirrors identical', async () => {
  assert.match(core, /data-panel-render-download/)
  assert.match(core, /data-panel-render-open/)
  assert.match(core, /data-panel-form-reset/)
  assert.match(core, /op: 'clear'/)
  assert.equal(html, htmlB)
})

console.log(`v940 round81: ${n}/${n} passed`)
