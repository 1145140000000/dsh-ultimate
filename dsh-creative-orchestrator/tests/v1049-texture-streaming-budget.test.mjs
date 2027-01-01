
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  readCssSource,
  extractOrderedCssRange,
  locateCssMarkersAcrossFiles,
  loadDataShardRuntime,
  getDataShardFunction,
  loadCoreModuleRuntime,
  panelTemplateOrder,
} from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  TEXTURE_STREAMING_BUDGET_DEFAULTS,
  computeTextureStreamingBudgetValue,
  computeTextureStreamingBudgetFinite,
  sanitizeTextureStreamingBudgetParam,
  validateTextureStreamingBudget,
  buildTextureStreamingBudgetSnapshot,
} from '../lib/texture-streaming-budget.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')
const orchRoot = path.join(rootDir, 'dsh-creative-orchestrator')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(),
    id,
    className: '',
    textContent: '',
    children: [],
    get firstChild() { return this.children[0] || null },
    appendChild(child) {
      this.children.push(child)
      return child
    },
    removeChild(child) {
      const i = this.children.indexOf(child)
      if (i >= 0) this.children.splice(i, 1)
      return child
    },
    replaceChildren(...nodes) {
      this.children = [...nodes]
    },
  }
}

function createMockDocument() {
  const ids = [
    'textureStreamingBudgetPanel',
    'textureStreamingBudgetAdvisoryBadge',
    'textureStreamingBudgetModelBadge',
    'textureStreamingBudgetStatusBadge',
    'textureStreamingBudgetSpecGrid',
    'textureStreamingBudgetCurveBox',
    'textureStreamingBudgetAlertsBox',
  ]

  const map = new Map(
    ids.map((id) => [id, createMockElement('div', id)]),
  )

  return {
    getElementById(id) {
      return map.get(id) || null
    },
    createElement(tag) {
      return createMockElement(tag)
    },
  }
}

let passed = 0

function t(name, fn) {
  fn()
  passed += 1
  console.log('[PASS] ' + name)
}

function run() {
  t('defaults advisoryOnly hardBlock false prior', () => {
    assert.equal(TEXTURE_STREAMING_BUDGET_DEFAULTS.advisoryOnly, true)
    assert.equal(TEXTURE_STREAMING_BUDGET_DEFAULTS.hardBlock, false)
    assert.equal(TEXTURE_STREAMING_BUDGET_DEFAULTS.sourceTier, 'prior')
    assert.equal(TEXTURE_STREAMING_BUDGET_DEFAULTS.version, '3.0.681')
  })

  t('value formula', () => {
    assert.ok(
      Math.abs(
        computeTextureStreamingBudgetValue(0.9, 0.85) - 0.765,
      ) < 0.01,
    )
  })

  t('finite guard', () => {
    assert.equal(computeTextureStreamingBudgetFinite(0.9, 0.85), true)
  })

  t('missing data honestly reports not_evaluated', () => {
    const v = validateTextureStreamingBudget({})

    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
    assert.equal(v.evaluatedCount, 0)
  })

  t('domain mip bias out of advisory band warns', () => {
    const v = validateTextureStreamingBudget({
      mipBias: 2,
    })

    assert.equal(v.status, 'warn')
    assert.ok(
      v.warnings.some(
        warning =>
          warning.code === 'MIP_BIAS_OUT_OF_BAND' &&
          warning.field === 'mipBias',
      ),
    )
  })

  t('domain declaredIntent exemption leaves trace', () => {
    const v = validateTextureStreamingBudget({
      mipBias: 2,
      declaredIntent: ['MIP_BIAS_OUT_OF_BAND'],
    })

    assert.equal(v.status, 'pass')
    assert.equal(v.warnings.length, 1)
    assert.equal(v.exemptions.length, 1)
    assert.equal(v.exemptions[0].code, 'MIP_BIAS_OUT_OF_BAND')
    assert.equal(v.exemptions[0].field, 'mipBias')
    assert.equal(v.exemptions[0].exempted, true)
    assert.equal(v.exempted, true)
  })

  t('domain sanitize clamps and normalizes intent', () => {
    const s = sanitizeTextureStreamingBudgetParam({
      mipBias: 1e9,
      declaredIntent: '<b>MIP_BIAS_OUT_OF_BAND</b>',
    })

    assert.equal(s.mipBias, 4)
    assert.ok(Array.isArray(s.declaredIntent))
    assert.deepEqual(
      s.declaredIntent,
      ['MIP_BIAS_OUT_OF_BAND'],
    )
    assert.ok(
      s.declaredIntent.every(code => !/[<>]/.test(code)),
    )
  })

  t('domain snapshot cards and renderer validation contract', () => {
    const snap = buildTextureStreamingBudgetSnapshot({
      mipBias: 2,
      maxDerivative: 4,
    })

    assert.equal(snap.status, 'warn')
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.cardCount, 3)

    // Core module #91 consumes these nested renderer fields.
    assert.equal(snap.validation.status, 'warn')
    assert.equal(snap.validation.sanitized.mipBias, 2)
    assert.equal(snap.computedMipLevel, 4)
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')

    assert.equal(htmlA, htmlB)

    const cssSource = readCssSource(
      'ui/dsh-styles-panels.css',
      { root: orchRoot },
    )

    const css = extractOrderedCssRange(cssSource, {
      startMarker: '/* v3.0.681 ',
      endMarker: '/* v3.0.680 ',
      label: 'v1049-texture-streaming-budget.test.mjs CSS',
    })

    assert.ok(
      css.includes('var(--surface-solid)') &&
      css.includes('var(--ink)') &&
      css.includes('var(--ink2)') &&
      !css.includes('#ffffff'),
    )

    assert.ok(!css.includes('linear-gradient'))

    const panelPosition = panelTemplateOrder(
      'textureStreamingBudgetPanel',
      { uiDir: path.join(orchRoot, 'ui') },
    )

    const previousPosition = panelTemplateOrder(
      'frameGenerationInterpolationPanel',
      { uiDir: path.join(orchRoot, 'ui') },
    )

    assert.ok(panelPosition < previousPosition, 'panel order')

    const shardSource = fs.readFileSync(
      path.join(orchRoot, 'ui/dsh-data-shard-1.js'),
      'utf8',
    )

    const registrationStart = shardSource.indexOf(
      'reg("textureStreamingBudgetPanel"',
    )

    assert.notEqual(registrationStart, -1, 'panel registration missing')

    const nextRegistration = shardSource.indexOf(
      '\n  reg(',
      registrationStart + 1,
    )

    const body = shardSource.slice(
      registrationStart,
      nextRegistration === -1
        ? shardSource.length
        : nextRegistration,
    )

    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()

    const runtime = loadDataShardRuntime({
      shardId: 1,
      shardPath: 'ui/dsh-data-shard-1.js',
      root: orchRoot,
      createSandbox: () => ({
        document: mockDoc,
        window: {},
      }),
      filename: 'dsh-data-shard-1.js',
    })

    const renderFn = getDataShardFunction(runtime, {
      panelId: 'textureStreamingBudgetPanel',
      functionName: 'renderTextureStreamingBudgetPanel',
    })

    const sandbox = {
      window: {
        renderTextureStreamingBudgetPanel: renderFn,
      },
    }

    assert.equal(
      typeof sandbox.window.renderTextureStreamingBudgetPanel,
      'function',
    )

    const snap = buildTextureStreamingBudgetSnapshot({
      mipBias: 2,
      maxDerivative: 4,
    })

    const res = sandbox.window.renderTextureStreamingBudgetPanel(snap)

    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(
      mockDoc.getElementById(
        'textureStreamingBudgetStatusBadge',
      ).textContent,
      'warn',
    )
  })

  console.log(
    'v1049-texture-streaming-budget: ' +
    passed + '/' + passed + ' passed',
  )
}

run()
