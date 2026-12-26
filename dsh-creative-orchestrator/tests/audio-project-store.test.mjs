import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStore } from '../lib/store.js'
import { createAudioProject } from '../lib/audio-edit-project.js'

test('audio projects persist through the existing atomic record store', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-project-'))
  try {
    const store = createStore(root)
    const project = createAudioProject({ name: 'Persisted mix' })
    const saved = await store.writeRecord('audio-projects', project.id, project)
    assert.equal(saved.area, 'audio-projects')
    assert.deepEqual(await store.readRecord('audio-projects', project.id), project)
    assert.equal((await store.listRecords('audio-projects')).length, 1)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})


test('audio project updateRecord serializes concurrent read-modify-write edits', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-project-cas-'))
  try {
    const store = createStore(root)
    const project = createAudioProject({ name: 'Concurrent mix' })
    await store.writeRecord('audio-projects', project.id, { ...project, counter: 0 })
    await Promise.all(Array.from({ length: 40 }, () => store.updateRecord('audio-projects', project.id, current => ({ ...current, counter: current.counter + 1 }))))
    assert.equal((await store.readRecord('audio-projects', project.id)).counter, 40)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('createRecord is create-only and never overwrites an existing project', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-audio-project-create-only-'))
  try {
    const store = createStore(root)
    const project = createAudioProject({ id: 'imported-project', name: 'Original' })
    await store.createRecord('audio-projects', project.id, project)
    await assert.rejects(() => store.createRecord('audio-projects', project.id, { ...project, name: 'Overwrite' }), /already exists/)
    assert.equal((await store.readRecord('audio-projects', project.id)).name, 'Original')
  } finally { await rm(root, { recursive: true, force: true }) }
})
