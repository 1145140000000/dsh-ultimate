import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'

import {
  collectPanelShards,
  loadPanelTemplate,
  assertPanelTemplate,
} from './panel-shard-templates.mjs'

function resolveFromRoot(root, relativePath) {
  assert.equal(typeof relativePath, 'string', 'relativePath must be a string')
  assert.ok(relativePath.length > 0, 'relativePath must not be empty')
  assert.ok(!path.isAbsolute(relativePath), 'relativePath must be relative')

  const absoluteRoot = path.resolve(root)
  const absolutePath = path.resolve(absoluteRoot, relativePath)
  const relative = path.relative(absoluteRoot, absolutePath)

  assert.ok(
    relative !== '..' &&
      !relative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relative),
    `path escapes root: ${relativePath}`,
  )

  return absolutePath
}

export function readCssSource(relativePath, { root }) {
  assert.ok(root, 'root is required')
  const filename = resolveFromRoot(root, relativePath)
  return fs.readFileSync(filename, 'utf8')
}

/**
 * Extract an ordered range from one source file.
 *
 * The end marker search deliberately starts after the start marker.
 * Marker names may recur later in the same CSS file.
 */
export function extractOrderedCssRange(
  source,
  { startMarker, endMarker, label = 'CSS range' },
) {
  assert.equal(typeof source, 'string', `${label}: source must be a string`)
  assert.equal(typeof startMarker, 'string', `${label}: startMarker required`)
  assert.equal(typeof endMarker, 'string', `${label}: endMarker required`)

  const start = source.indexOf(startMarker)
  assert.notEqual(start, -1, `${label}: start marker missing: ${startMarker}`)

  const end = source.indexOf(endMarker, start + startMarker.length)
  assert.notEqual(end, -1, `${label}: end marker missing after start: ${endMarker}`)
  assert.ok(end > start, `${label}: invalid marker order`)

  return source.slice(start, end)
}

/**
 * Locate markers independently. Cross-file offsets have no ordering meaning:
 * this helper never compares offsets from different files and never joins CSS.
 */
export function locateCssMarkersAcrossFiles({
  root,
  start,
  end,
  label = 'CSS markers',
}) {
  assert.ok(root, `${label}: root is required`)
  assert.ok(start?.relativePath && start?.marker, `${label}: start marker descriptor required`)
  assert.ok(end?.relativePath && end?.marker, `${label}: end marker descriptor required`)

  const startSource = readCssSource(start.relativePath, { root })
  const endSource = start.relativePath === end.relativePath
    ? startSource
    : readCssSource(end.relativePath, { root })

  const startIndex = startSource.indexOf(start.marker)
  const endIndex = endSource.indexOf(end.marker)

  assert.notEqual(startIndex, -1, `${label}: start marker missing in ${start.relativePath}`)
  assert.notEqual(endIndex, -1, `${label}: end marker missing in ${end.relativePath}`)

  if (start.relativePath === end.relativePath) {
    assert.ok(endIndex > startIndex, `${label}: markers are not ordered in the same file`)
  }

  return {
    start: {
      relativePath: start.relativePath,
      index: startIndex,
      source: startSource,
    },
    end: {
      relativePath: end.relativePath,
      index: endIndex,
      source: endSource,
    },
    sameFile: start.relativePath === end.relativePath,
  }
}

/**
 * GPT r45 cluster-1 helper: locate a CSS marker across the split CSS
 * sources. Ambiguity across files is an error, never a silent first match.
 */
export function findCssMarkerSource(
  marker,
  { root, files = [
    'ui/dsh-styles-panels.css',
    'ui/dsh-styles-core.css',
  ] } = {},
) {
  const matches = []

  for (const relativePath of files) {
    const source = readCssSource(relativePath, { root })
    if (source.includes(marker)) {
      matches.push({ relativePath, source })
    }
  }

  if (matches.length === 0) {
    throw new Error(`CSS marker not found: ${marker}`)
  }

  if (matches.length > 1) {
    throw new Error(
      `CSS marker is ambiguous across sources: ${marker} `
      + matches.map((item) => item.relativePath).join(', '),
    )
  }

  return matches[0]
}

/**
 * GPT r45/r49 cluster-1 helper: exactly one CSS file may contain both
 * markers, start before end in that file. Cross-file offsets are never
 * compared and ambiguity is an error (v122 stray marker in core.css).
 */
export function extractOrderedCssRangeFromSources(
  startMarker,
  endMarker,
  { root, files = [
    'ui/dsh-styles-panels.css',
    'ui/dsh-styles-core.css',
  ], label = 'CSS range' } = {},
) {
  const candidates = []

  for (const relativePath of files) {
    const source = readCssSource(relativePath, { root })
    const start = source.indexOf(startMarker)
    const end = source.indexOf(endMarker)

    if (start !== -1 && end !== -1) {
      candidates.push({ relativePath, source, start, end })
    }
  }

  if (candidates.length !== 1) {
    throw new Error(
      `${label}: expected exactly one CSS file containing both markers; `
      + `found ${candidates.length}: ${candidates.map((x) => x.relativePath).join(', ')}`,
    )
  }

  const candidate = candidates[0]

  assert.ok(
    candidate.start < candidate.end,
    `${label}: start marker must precede end marker in ${candidate.relativePath}`,
  )

  return extractOrderedCssRange(candidate.source, {
    startMarker,
    endMarker,
    label: `${label} (${candidate.relativePath})`,
  })
}

/**
 * GPT r49: locate the single Core module owning a panel, by explicit
 * getElementById('panelId') / id: 'panelId' binding only.
 */
export function findCoreModuleNumber(source, panelId) {
  assert.equal(typeof source, 'string', 'Core source must be a string')
  assert.equal(typeof panelId, 'string', 'panelId must be a string')
  assert.ok(panelId.length > 0, 'panelId must not be empty')

  const escapedId = panelId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const panelPattern = new RegExp(
    `(?:getElementById\\s*\\(\\s*['"]${escapedId}['"]|`
    + `id\\s*:\\s*['"]${escapedId}['"])`,
  )

  const markerPattern = /\/\*\s*---\s*Core module #(\d+)\s*\([^]*?\)\s*---\s*\*\//g
  const markers = [...source.matchAll(markerPattern)]

  assert.ok(markers.length > 0, 'No Core module markers found')

  const matches = []

  for (let i = 0; i < markers.length; i++) {
    const start = markers[i].index
    const end = i + 1 < markers.length
      ? markers[i + 1].index
      : source.length
    const body = source.slice(start, end)

    if (panelPattern.test(body)) {
      matches.push(Number(markers[i][1]))
    }
  }

  assert.equal(
    matches.length,
    1,
    `Expected exactly one Core module for ${panelId}; found ${matches.join(', ') || 'none'}`,
  )

  return matches[0]
}

export function loadCorePanelRuntime({
  coreSource,
  panelId,
  createSandbox,
  filename = 'dsh-core-panel.js',
}) {
  const moduleNumber = findCoreModuleNumber(coreSource, panelId)

  const runtime = loadCoreModuleRuntime({
    source: coreSource,
    moduleNumber,
    createSandbox,
    filename,
  })

  return {
    ...runtime,
    moduleNumber,
  }
}

export async function readDecodedPanelIds(panelId, { uiDir }) {
  const template = await readPanelTemplate(panelId, { uiDir })

  assert.equal(
    typeof template,
    'string',
    `decoded template must be a string: ${panelId}`,
  )

  return new Set(
    [...template.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)]
      .map((match) => match[1]),
  )
}

/**
 * GPT r49 adapted to actual index format: ui/dsh-data-index.js assigns
 * window.__DSH_DATA_INDEX__ = { panelId: shardIdx }.
 */
export function readPanelDataShardIndex({ uiDir }) {
  assert.ok(uiDir, 'uiDir is required')
  const source = fs.readFileSync(path.join(uiDir, 'dsh-data-index.js'), 'utf8')
  const sandbox = { window: {} }
  vm.runInNewContext(source, sandbox, { filename: 'dsh-data-index.js', timeout: 10_000 })
  const index = sandbox.window.__DSH_DATA_INDEX__
  assert.ok(index && typeof index === 'object', 'data shard index missing')
  return index
}

export function getPanelDataShardId(index, panelId) {
  const shardId = index?.[panelId]

  assert.ok(
    Number.isInteger(shardId) && shardId >= 0,
    `No data shard mapping for panel ${panelId}`,
  )

  return shardId
}

/**
 * Reuse the project's canonical template decoder and assertions.
 * No second template parser or decoder is introduced here.
 */
export function readPanelTemplate(panelId, { uiDir }) {
  assert.ok(uiDir, 'uiDir is required')
  return loadPanelTemplate(panelId, { uiDir })
}

export function assertDecodedPanelTemplate(panelId, { uiDir }) {
  assert.ok(uiDir, 'uiDir is required')
  return assertPanelTemplate(panelId, { uiDir })
}

export function readPanelShardIndex({ uiDir }) {
  assert.ok(uiDir, 'uiDir is required')
  return collectPanelShards(uiDir)
}

/**
 * Execute the complete data shard.
 *
 * The shard registers a map of panelId -> initializer callbacks through
 * window.__dshRegisterDataShard(shardId, fns). It does not directly expose
 * each renderer until the corresponding panel initializer is invoked.
 */
export function loadDataShardRuntime({
  shardId,
  shardPath,
  root,
  createSandbox,
  filename,
}) {
  assert.ok(Number.isInteger(shardId) && shardId >= 0, 'valid shardId required')
  assert.ok(root, 'root is required')
  assert.ok(shardPath, 'shardPath is required')
  assert.equal(typeof createSandbox, 'function', 'createSandbox must be a function')

  const absolutePath = resolveFromRoot(root, shardPath)
  const source = fs.readFileSync(absolutePath, 'utf8')

  const sandbox = createSandbox()
  assert.ok(sandbox && typeof sandbox === 'object', 'createSandbox must return a sandbox')
  assert.ok(sandbox.document, 'sandbox.document is required')

  if (!sandbox.window) sandbox.window = {}
  if (!sandbox.window.document) sandbox.window.document = sandbox.document

  const registrations = new Map()
  let registrationCalls = 0

  sandbox.window.__dshRegisterDataShard = (receivedShardId, fns) => {
    registrationCalls += 1

    assert.equal(
      registrationCalls,
      1,
      `data shard ${shardId} registered more than once`,
    )
    assert.equal(receivedShardId, shardId, 'registered shard id mismatch')
    assert.ok(fns && typeof fns === 'object', 'data shard registrations must be an object')

    for (const [panelId, initializers] of Object.entries(fns)) {
      assert.ok(Array.isArray(initializers), `${panelId}: initializer list must be an array`)
      assert.ok(
        initializers.every((initializer) => typeof initializer === 'function'),
        `${panelId}: every initializer must be a function`,
      )
      registrations.set(panelId, initializers)
    }
  }

  vm.runInNewContext(source, sandbox, {
    filename: filename || shardPath,
    timeout: 10_000,
  })

  assert.equal(
    registrationCalls,
    1,
    `data shard ${shardId} did not register exactly once`,
  )

  return {
    shardId,
    source,
    sandbox,
    window: sandbox.window,
    document: sandbox.document,
    registrations,
  }
}

/**
 * Invoke the panel's registered initializers after the caller has created
 * the target panel node in the mock document.
 *
 * Returns the renderer installed by the initializer.
 */
export function getDataShardFunction(
  runtime,
  { panelId, functionName },
) {
  assert.ok(runtime?.registrations instanceof Map, 'invalid data shard runtime')
  assert.ok(panelId, 'panelId is required')
  assert.ok(functionName, 'functionName is required')

  const initializers = runtime.registrations.get(panelId)
  assert.ok(initializers?.length, `panel ${panelId} is not registered in shard ${runtime.shardId}`)

  // The module IIFE returns early if the panel root does not exist.
  assert.ok(
    runtime.document.getElementById(panelId),
    `mock document must contain #${panelId} before initialization`,
  )

  for (const initialize of initializers) initialize()

  const renderer = runtime.window[functionName]
  assert.equal(
    typeof renderer,
    'function',
    `${panelId}: initializer did not install window.${functionName}`,
  )

  return renderer
}

/**
 * Return one complete Core module, excluding the next Core module.
 */
export function extractCoreModule(source, moduleNumber) {
  assert.equal(typeof source, 'string', 'Core source must be a string')
  assert.ok(Number.isInteger(moduleNumber) && moduleNumber >= 0, 'invalid Core module number')

  const markerPrefix = `/* --- Core module #${moduleNumber} (`
  const start = source.indexOf(markerPrefix)

  assert.notEqual(start, -1, `Core module #${moduleNumber} marker missing`)

  const nextMarker = /\/\* --- Core module #\d+ \(/g
  nextMarker.lastIndex = start + markerPrefix.length
  const next = nextMarker.exec(source)
  const end = next ? next.index : source.length

  assert.ok(end > start, `Core module #${moduleNumber} has an invalid range`)

  return source.slice(start, end)
}

/**
 * Execute a complete extracted Core module.
 *
 * Core modules are wrapped in __dshRun(moduleNumber, callback). This adapter
 * invokes the callback only for the requested module.
 */
export function loadCoreModuleRuntime({
  source,
  moduleNumber,
  createSandbox,
  filename,
}) {
  assert.equal(typeof source, 'string', 'Core source is required')
  assert.ok(Number.isInteger(moduleNumber), 'valid moduleNumber required')
  assert.equal(typeof createSandbox, 'function', 'createSandbox must be a function')

  const moduleSource = extractCoreModule(source, moduleNumber)
  const sandbox = createSandbox()

  assert.ok(sandbox && typeof sandbox === 'object', 'createSandbox must return a sandbox')
  assert.ok(sandbox.document, 'sandbox.document is required')

  if (!sandbox.window) sandbox.window = {}
  if (!sandbox.window.document) sandbox.window.document = sandbox.document

  let invoked = false
  sandbox.__dshRun = (receivedModuleNumber, callback) => {
    if (receivedModuleNumber !== moduleNumber) return
    assert.equal(invoked, false, `Core module #${moduleNumber} invoked more than once`)
    assert.equal(typeof callback, 'function', `Core module #${moduleNumber} callback missing`)
    invoked = true
    callback()
  }

  vm.runInNewContext(moduleSource, sandbox, {
    filename: filename || `dsh-core-module-${moduleNumber}.js`,
    timeout: 10_000,
  })

  assert.equal(invoked, true, `Core module #${moduleNumber} did not execute`)

  return {
    moduleNumber,
    source: moduleSource,
    sandbox,
    window: sandbox.window,
    document: sandbox.document,
  }
}

// Muse adaptation (r40 pilot): panel DOM order lives in panel-shard payload
// registration order, not dsh-data-index order. Sync cached lookup.
const panelOrderCache = new Map()
export function panelTemplateOrder(panelId, { uiDir }) {
  assert.ok(uiDir, 'uiDir is required')
  if (!panelOrderCache.has(uiDir)) {
    const order = new Map()
    let pos = 0
    for (let i = 0; i < 8; i += 1) {
      const source = fs.readFileSync(path.join(uiDir, `dsh-panel-shard-${i}.js`), 'utf8')
      for (const match of source.matchAll(/"([A-Za-z0-9_]+Panel)":"/g)) {
        if (!order.has(match[1])) order.set(match[1], pos++)
      }
    }
    panelOrderCache.set(uiDir, order)
  }
  const pos = panelOrderCache.get(uiDir).get(panelId)
  assert.notEqual(pos, undefined, `panel template order missing: ${panelId}`)
  return pos
}

// GPT r50 §3: ordered source range with boundary assertions.
export function extractOrderedSourceRange(source, startMarker, endMarker, label = 'source range') {
  assert.equal(typeof source, 'string', `${label}: source must be a string`);
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, `${label}: missing start marker ${startMarker}`);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, `${label}: missing end marker ${endMarker}`);
  assert.ok(start < end, `${label}: start must precede end`);
  return source.slice(start, end);
}
