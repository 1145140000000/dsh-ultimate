import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderPrecheck, RENDER_TOOLS, RENDER_EXEMPT } from '../lib/compact-gateway.js'
import { saveThinkingManifest } from '../lib/thinking-flow.js'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'

const NON_RENDER = {
  creative_audio_pipeline_all: 'audio pipeline, no video render',
  creative_audio_project_document_export: 'document export',
  creative_audio_project_export: 'audio project export',
  creative_audio_stems_export: 'stem export',
  creative_audio_track_export: 'track export',
  creative_jianying_draft_export: 'draft export, renders in external editor',
  creative_linux_otio_export: 'timeline interchange export',
  creative_render_job_claim: 'job bookkeeping',
  creative_render_job_create: 'job bookkeeping',
  creative_render_job_heartbeat: 'job bookkeeping',
  creative_render_job_lease_release: 'job bookkeeping',
  creative_render_job_list: 'job bookkeeping',
  creative_render_job_update: 'job bookkeeping',
  creative_render_lease_recover: 'job bookkeeping',
  creative_render_release_approve: 'approval bookkeeping',
  creative_render_resource_register: 'resource bookkeeping',
  creative_subtitle_export: 'subtitle file export',
}
test('v389 every suspicious-named tool is render-gated or explicitly exempted with reason', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const files = [join(root, 'index.js'), ...readdirSync(join(root, 'lib/registrars')).map(f => join(root, 'lib/registrars', f))]
  const names = new Set()
  for (const f of files) {
    for (const m of readFileSync(f, 'utf8').matchAll(/'(creative_[a-z0-9_]+)'/g)) names.add(m[1])
  }
  const suspicious = [...names].filter(n => /render|produce|pipeline|reel|export/.test(n))
  assert.ok(suspicious.length > 10)
  for (const name of suspicious) {
    const classified = RENDER_TOOLS.has(name) || RENDER_EXEMPT.has(name) || (name in NON_RENDER && NON_RENDER[name].length > 3)
    assert.ok(classified, `${name} must be in RENDER_TOOLS, RENDER_EXEMPT, or NON_RENDER with reason`)
  }
})
test('v389 approved manifest with mismatched inputs hash or expired waiver is denied', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-render2-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await saveThinkingManifest(dir, { projectId: 'p2', revision: 1, state: 'approved', planHash: 'x', inputsHash: 'aaa', waiver: null, approvedAt: 1 })
  const mismatch = await renderPrecheck('creative_render_execute', { projectId: 'p2', inputsHash: 'bbb' }, { dir, audit: [] })
  assert.equal(mismatch.ok, false)
  assert.equal(mismatch.code, 'inputs-hash-mismatch')
  await saveThinkingManifest(dir, { projectId: 'p3', revision: 1, state: 'approved', planHash: 'x', inputsHash: 'aaa', waiver: { waiverId: 'w1', actor: 'user', reason: 'r', planHash: 'x', expiresAt: Date.now() - 1000 }, approvedAt: 1 })
  const expired = await renderPrecheck('creative_render_execute', { projectId: 'p3' }, { dir, audit: [] })
  assert.equal(expired.ok, false)
  assert.equal(expired.code, 'waiver-expired')
})
