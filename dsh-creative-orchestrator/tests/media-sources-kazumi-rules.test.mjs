import test from 'node:test'
import assert from 'node:assert/strict'

import {
  validateKazumiRule,
  validateKazumiRulesImport,
  exportKazumiRules,
  createMediaSourceRegistry,
  OFFICIAL_KAZUMI_RULES_REPO,
} from '../lib/media-sources.js'

function makeRule(overrides = {}) {
  return {
    name: 'Example Anime',
    version: '1.2.3',
    api: 1,
    type: 'anime',
    baseURL: 'https://example.com',
    searchURL: '/search?q={{keyword}}',
    searchList: '//div[@class="result"]',
    searchName: '//a/text()',
    searchResult: '//a/@href',
    detailURL: '/detail/{{id}}',
    cover: '//img/@src',
    description: '//p/text()',
    ...overrides,
  }
}

test('Kazumi rule validation returns valid and preserves complete rule semantics', () => {
  const input = makeRule({
    searchList: '//main/article',
    searchName: '//h2/text()',
    searchResult: '//a/@href',
    customSelector: {
      episodeList: '//ul/li',
      episodeName: './a/text()',
      episodeUrl: './a/@href',
    },
  })

  const result = validateKazumiRule(input)

  assert.equal(result.status, 'valid')
  assert.equal(result.ok, true)
  assert.deepEqual(result.normalized, input)
  assert.notEqual(result.normalized, input)
  assert.deepEqual(result.normalized.customSelector, input.customSelector)
})

test('Kazumi rule validation returns invalid for malformed rules', () => {
  const result = validateKazumiRule({
    name: 'Missing fields',
    baseURL: 'http://example.com',
  })

  assert.equal(result.status, 'invalid')
  assert.equal(result.ok, false)
  assert.ok(result.errors.some(error => error.includes('version')))
  assert.ok(result.errors.some(error => error.includes('baseURL')))
})

test('Kazumi rule validation returns unsupported for valid but unsupported API levels', () => {
  const result = validateKazumiRule(makeRule({ api: 10 }))

  assert.equal(result.status, 'unsupported')
  assert.equal(result.ok, false)
  assert.deepEqual(result.errors, [])
  assert.ok(result.unsupported.some(reason => reason.includes('API level')))
  assert.equal(result.normalized.api, 10)
})

test('Kazumi rule validation returns unsupported for unsupported rule types', () => {
  const result = validateKazumiRule(makeRule({ type: 'live' }))

  assert.equal(result.status, 'unsupported')
  assert.equal(result.ok, false)
  assert.ok(result.unsupported.some(reason => reason.includes('rule type')))
})

test('Kazumi rule validation rejects credential-bearing fields', () => {
  const result = validateKazumiRule(makeRule({
    headers: {
      Authorization: 'Bearer example-token',
    },
  }))

  assert.equal(result.status, 'invalid')
  assert.ok(result.errors.some(error => error.includes('credential-bearing field')))
})

test('Kazumi import accepts a JSON string and validates every rule', () => {
  const payload = JSON.stringify({
    schemaVersion: 1,
    rules: [makeRule(), makeRule({ name: 'Second Anime' })],
  })

  const result = validateKazumiRulesImport(payload)

  assert.equal(result.ok, true)
  assert.equal(result.status, 'valid')
  assert.equal(result.rules.length, 2)
})

test('Kazumi import rejects malformed JSON', () => {
  const result = validateKazumiRulesImport('{broken')

  assert.equal(result.ok, false)
  assert.equal(result.status, 'invalid')
  assert.ok(result.errors[0].includes('valid JSON'))
})

test('Kazumi import rejects the complete batch when any rule is invalid', () => {
  const result = validateKazumiRulesImport([
    makeRule(),
    { name: 'Broken Rule' },
  ])

  assert.equal(result.ok, false)
  assert.equal(result.status, 'invalid')
  assert.deepEqual(result.rules, [])
  assert.equal(result.invalid.length, 1)
})

test('Kazumi import rejects the complete batch when any rule is unsupported', () => {
  const result = validateKazumiRulesImport([
    makeRule(),
    makeRule({ name: 'Unsupported Rule', api: 10 }),
  ])

  assert.equal(result.ok, false)
  assert.equal(result.status, 'unsupported')
  assert.deepEqual(result.rules, [])
  assert.equal(result.unsupported.length, 1)
})

test('Kazumi import rejects duplicate rule names case-insensitively', () => {
  const result = validateKazumiRulesImport([
    makeRule({ name: 'Example' }),
    makeRule({ name: 'example' }),
  ])

  assert.equal(result.ok, false)
  assert.equal(result.status, 'invalid')
  assert.equal(result.invalid.length, 1)
  assert.deepEqual(result.rules, [])
})

test('registry import is atomic and leaves existing rules untouched on failure', () => {
  const registry = createMediaSourceRegistry()

  const first = makeRule({ name: 'Existing Rule' })
  assert.equal(registry.importKazumiRules([first]).ok, true)

  const failed = registry.importKazumiRules([
    makeRule({ name: 'Would Be Added' }),
    makeRule({ name: 'Invalid Rule', api: 99 }),
  ])

  assert.equal(failed.ok, false)
  assert.equal(failed.imported, 0)

  const current = registry.getUserKazumiRules()

  assert.equal(current.length, 1)
  assert.equal(current[0].name, 'Existing Rule')
  assert.equal(
    current.some(rule => rule.name === 'Would Be Added'),
    false,
  )
})

test('registry import replaces same-name user rules only after full validation', () => {
  const registry = createMediaSourceRegistry()

  registry.importKazumiRules([
    makeRule({ name: 'Replace Me', searchList: '//old' }),
  ])

  const result = registry.importKazumiRules([
    makeRule({ name: 'Replace Me', searchList: '//new' }),
  ])

  assert.equal(result.ok, true)

  const rules = registry.getUserKazumiRules()
  assert.equal(rules.length, 1)
  assert.equal(rules[0].searchList, '//new')
})

test('registry export contains user rules but not built-in repositories', () => {
  const registry = createMediaSourceRegistry()

  registry.importKazumiRules([
    makeRule({ name: 'User Rule' }),
  ])

  const result = registry.exportKazumiRules()

  assert.equal(result.ok, true)
  assert.equal(result.data.schemaVersion, 1)
  assert.equal(result.data.rules.length, 1)
  assert.equal(result.data.rules[0].name, 'User Rule')

  const serialized = JSON.stringify(result.data)

  assert.equal(serialized.includes(OFFICIAL_KAZUMI_RULES_REPO.id), false)
  assert.equal(serialized.includes('Predidit/KazumiRules'), false)
})

test('standalone export accepts only user-rule collections', () => {
  const result = exportKazumiRules([
    makeRule({ name: 'Exported Rule' }),
  ])

  assert.equal(result.ok, true)
  assert.equal(result.data.rules.length, 1)

  const invalid = exportKazumiRules({
    kazumiRepos: [OFFICIAL_KAZUMI_RULES_REPO],
  })

  assert.equal(invalid.ok, false)
})

test('import/export/import preserves rule semantics', () => {
  const original = makeRule({
    name: 'Round Trip',
    searchList: '//section[@id="items"]/article',
    searchName: './/h3/text()',
    searchResult: './/a/@href',
    custom: {
      nested: ['one', 'two'],
      enabled: true,
    },
  })

  const firstRegistry = createMediaSourceRegistry()
  assert.equal(firstRegistry.importKazumiRules([original]).ok, true)

  const exported = firstRegistry.exportKazumiRules()
  assert.equal(exported.ok, true)

  const secondRegistry = createMediaSourceRegistry()
  const imported = secondRegistry.importKazumiRules(exported.data)

  assert.equal(imported.ok, true)
  assert.deepEqual(
    secondRegistry.getUserKazumiRules(),
    firstRegistry.getUserKazumiRules(),
  )
})

test('mutating an exported rule does not mutate registry state', () => {
  const registry = createMediaSourceRegistry()
  registry.importKazumiRules([makeRule()])

  const exported = registry.exportKazumiRules()
  exported.data.rules[0].searchList = '//tampered'

  assert.notEqual(
    registry.getUserKazumiRules()[0].searchList,
    '//tampered',
  )
})

test('mutating a returned user-rule snapshot does not mutate registry state', () => {
  const registry = createMediaSourceRegistry()
  registry.importKazumiRules([makeRule()])

  const snapshot = registry.getUserKazumiRules()
  snapshot[0].searchList = '//tampered'

  assert.notEqual(
    registry.getUserKazumiRules()[0].searchList,
    '//tampered',
  )
})

test('registry snapshots continue to expose the built-in repository independently', () => {
  const registry = createMediaSourceRegistry()
  const snapshot = registry.snapshot()

  assert.ok(
    snapshot.kazumiRepos.some(repo => repo.id === OFFICIAL_KAZUMI_RULES_REPO.id),
  )
  assert.deepEqual(registry.getUserKazumiRules(), [])
})
