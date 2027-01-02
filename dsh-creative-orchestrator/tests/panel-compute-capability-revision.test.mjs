import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  createPanelComputeExecutor,
} from '../lib/panel-compute-registry.js'

test('getCapabilityRevision is stable for unchanged modules', () => {
  const dir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'panel-capability-revision-'),
  )

  try {
    fs.writeFileSync(
      path.join(dir, 'sample-panel.js'),
      'export function buildSampleSnapshot(input = {}) { return input }\n',
    )

    const executor = createPanelComputeExecutor({ libDir: dir })

    const first = executor.getCapabilityRevision(['samplePanel'])
    const second = executor.getCapabilityRevision(['samplePanel'])

    assert.match(first, /^[a-f0-9]{64}$/)
    assert.equal(second, first)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('getCapabilityRevision changes when a candidate module changes', async () => {
  const dir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'panel-capability-revision-'),
  )

  try {
    const modulePath = path.join(dir, 'sample-panel.js')

    fs.writeFileSync(
      modulePath,
      'export function buildSampleSnapshot(input = {}) { return input }\n',
    )

    const executor = createPanelComputeExecutor({ libDir: dir })
    const first = executor.getCapabilityRevision(['samplePanel'])

    // Ensure both size and file metadata change, independent of timestamp
    // granularity on the test filesystem.
    fs.writeFileSync(
      modulePath,
      'export function buildSampleSnapshot(input = {}) { return { ...input, changed: true } }\n',
    )

    const second = executor.getCapabilityRevision(['samplePanel'])

    assert.notEqual(second, first)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('getCapabilityRevision is independent of input order and duplicates', () => {
  const dir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'panel-capability-revision-'),
  )

  try {
    fs.writeFileSync(
      path.join(dir, 'alpha-panel.js'),
      'export function buildAlphaSnapshot(input = {}) { return input }\n',
    )
    fs.writeFileSync(
      path.join(dir, 'beta-panel.js'),
      'export function buildBetaSnapshot(input = {}) { return input }\n',
    )

    const executor = createPanelComputeExecutor({ libDir: dir })

    assert.equal(
      executor.getCapabilityRevision(['alphaPanel', 'betaPanel']),
      executor.getCapabilityRevision(['betaPanel', 'alphaPanel', 'alphaPanel']),
    )
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
