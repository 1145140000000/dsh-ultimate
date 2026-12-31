import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  C2PA_CREDENTIAL_ACCEPTANCE_PLAN_DEFAULTS,
  computeC2paCredentialAcceptancePlanValue,
  computeC2paCredentialAcceptancePlanFinite,
  sanitizeC2paCredentialAcceptancePlanParam,
  validateC2paCredentialAcceptancePlan,
  buildC2paCredentialAcceptancePlanSnapshot,
} from '../lib/c2pa-credential-acceptance-plan.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(), id, className: '', textContent: '', children: [],
    get firstChild() { return this.children[0] || null },
    appendChild(child) { this.children.push(child); return child },
    removeChild(child) { const i = this.children.indexOf(child); if (i >= 0) this.children.splice(i, 1); return child },
    replaceChildren(...nodes) { this.children = [...nodes] },
  }
}

function createMockDocument() {
  const ids = ['c2paCredentialAcceptancePlanPanel', 'c2paCredentialAcceptancePlanAdvisoryBadge', 'c2paCredentialAcceptancePlanModelBadge', 'c2paCredentialAcceptancePlanStatusBadge', 'c2paCredentialAcceptancePlanSpecGrid', 'c2paCredentialAcceptancePlanCurveBox', 'c2paCredentialAcceptancePlanAlertsBox']
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  return {
    getElementById(id) { return map.get(id) || null },
    createElement(tag) { return createMockElement(tag) },
  }
}

let passed = 0
function t(name, fn) { fn(); passed += 1; console.log('[PASS] ' + name) }

function run() {
  t('defaults advisoryOnly hardBlock false prior', () => {
    assert.equal(C2PA_CREDENTIAL_ACCEPTANCE_PLAN_DEFAULTS.advisoryOnly, true)
    assert.equal(C2PA_CREDENTIAL_ACCEPTANCE_PLAN_DEFAULTS.hardBlock, false)
    assert.equal(C2PA_CREDENTIAL_ACCEPTANCE_PLAN_DEFAULTS.sourceTier, 'prior')
    assert.equal(C2PA_CREDENTIAL_ACCEPTANCE_PLAN_DEFAULTS.version, '3.0.2311')
  })

  t('value formula', () => { assert.ok(Math.abs(computeC2paCredentialAcceptancePlanValue(0.9, 0.85) - (0.765)) < 0.01) })
  t('finite guard', () => { assert.equal(computeC2paCredentialAcceptancePlanFinite(0.9, 0.85), true) })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateC2paCredentialAcceptancePlan({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateC2paCredentialAcceptancePlan({ coverageRatio: 0.1, errorRatio: 0.9 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateC2paCredentialAcceptancePlan({ ...{ coverageRatio: 0.1, errorRatio: 0.9 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeC2paCredentialAcceptancePlanParam({ coverageRatio: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.coverageRatio < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildC2paCredentialAcceptancePlanSnapshot({ coverageRatio: 0.1, errorRatio: 0.9 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssIdx = htmlA.indexOf('/* v3.0.2311 ')
    const prevCssIdx = htmlA.indexOf('/* v3.0.2310 ')
    assert.ok(cssIdx !== -1 && prevCssIdx !== -1 && cssIdx < prevCssIdx, 'CSS marker order')
    const css = htmlA.slice(cssIdx, prevCssIdx)
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const p = htmlA.indexOf('id="c2paCredentialAcceptancePlanPanel"')
    const prev = htmlA.indexOf('id="c2paRedactionTrustPlanPanel"')
    assert.ok(p !== -1 && prev !== -1 && p < prev, 'panel order')
    const anchor = htmlA.indexOf("document.getElementById('c2paCredentialAcceptancePlanPanel')")
    assert.ok(anchor !== -1)
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const body = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('c2paCredentialAcceptancePlanPanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)
    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderC2paCredentialAcceptancePlanPanel, 'function')
    const snap = buildC2paCredentialAcceptancePlanSnapshot({ coverageRatio: 0.1, errorRatio: 0.9 })
    const res = sandbox.window.renderC2paCredentialAcceptancePlanPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('c2paCredentialAcceptancePlanStatusBadge').textContent, 'warn')
  })

  console.log('v2695-c2pa-credential-acceptance-plan: ' + passed + '/' + passed + ' passed')
}

run()
