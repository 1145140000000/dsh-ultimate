import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

import {
  buildTimedScriptRehearsal,
  buildRehearsalStageHtml,
} from '../lib/timed-script-rehearsal.js'

const __TEST_DIR = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(__TEST_DIR, '..')
const CLI_BIN = join(PKG_ROOT, 'bin', 'dsh-studio.mjs')

test('v3.0.77 NLE rehearsal HTML includes timeline ticks, heatmap seek, word fill/seek, J/K/L, speed controls, tabular-nums, and reduced-motion', () => {
  const rehearsal = buildTimedScriptRehearsal({
    title: 'NLE <script>alert(1)</script> Review',
    script: 'Frame one. Frame two! Frame three.',
    durationSec: 6,
    pace: {
      durationSec: 6,
      cutCount: 2,
      cutDensityPerMin: 20,
      verdict: 'BALANCED',
      quietestWindow: { startSec: 0, endSec: 2, avgEnergy: 0.2 },
      busiestWindow: { startSec: 2, endSec: 4, avgEnergy: 0.9 },
      deadStretches: [],
      energyCurve: [
        { startSec: 0, endSec: 2, avgEnergy: 0.2 },
        { startSec: 2, endSec: 4, avgEnergy: 0.9 },
        { startSec: 4, endSec: 6, avgEnergy: 0.5 },
      ],
    },
  })
  const html = buildRehearsalStageHtml(rehearsal)

  // Security & zero-CDN invariants
  assert.doesNotMatch(html, /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i)
  assert.doesNotMatch(html, /\.innerHTML\s*=/)
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/, 'title must be escaped against XSS')

  // NLE UI & a11y markers
  assert.match(html, /cut-ticks/)
  assert.match(html, /heat-marker/)
  assert.match(html, /heat-seg-active/)
  assert.match(html, /word-fill/)
  assert.match(html, /word-near/)
  assert.match(html, /tabular-nums/)
  assert.match(html, /data-speed="0\.5"/)
  assert.match(html, /data-speed="1"/)
  assert.match(html, /data-speed="1\.5"/)
  assert.match(html, /data-speed="2"/)
  assert.match(html, /Space \/ J K L/)
  assert.match(html, /requestAnimationFrame/)
  assert.match(html, /prefers-reduced-motion:\s*reduce/)

  // Execute inline script in restricted VM with mock DOM
  const match = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(match)
  new vm.Script(match[1])

  const makeEl = () => ({
    style: {},
    textContent: '',
    className: '',
    value: '0',
    attrs: {},
    children: [],
    classList: { add: () => {}, remove: () => {} },
    setAttribute(k, v) { this.attrs[k] = v },
    getAttribute(k) { return this.attrs[k] },
    replaceChildren() { this.children = [] },
    appendChild(c) { this.children.push(c) },
    insertBefore(c) { this.children.push(c) },
    addEventListener: () => {},
    querySelectorAll: () => [],
    scrollIntoView: () => {},
    getBoundingClientRect: () => ({ left: 0, width: 400 }),
  })
  const els = new Map()
  const sandbox = {
    window: { location: { search: '' }, addEventListener: () => {}, requestAnimationFrame: () => 1, cancelAnimationFrame: () => {} },
    document: {
      body: makeEl(),
      getElementById(id) {
        if (!els.has(id)) els.set(id, makeEl())
        return els.get(id)
      },
      createElement: () => makeEl(),
    },
    Math,
    Number,
    String,
    Object,
    Array,
    JSON,
    isFinite,
  }
  const ctx = vm.createContext(sandbox, { codeGeneration: { strings: false, wasm: false } })
  vm.runInContext(match[1], ctx, { timeout: 2000 })

  const f = sandbox.window.renderRehearsalFrame(2.5)
  assert.equal(f.timecode, '00:02.15')
  assert.equal(f.playbackRate, 1)
  assert.ok(Number.isFinite(f.progressInWord))
  assert.ok(els.get('cutTicks').children.length >= 1)
  assert.ok(els.get('energyHeatmap').children.some((c) => /heat-seg-active/.test(c.className)))
})

test('v3.0.77 dashboard includes pure-CSS pace heatmap micro-motion and reduced-motion rule', () => {
  const dash = readFileSync(join(PKG_ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  const coreStyles = readFileSync(join(PKG_ROOT, 'ui', 'dsh-styles-core.css'), 'utf8')
  assert.match(coreStyles, /\.dsh-pace-bar/)
  assert.match(coreStyles, /\.dsh-pace-seg:hover/)
  assert.match(dash, /prefers-reduced-motion:\s*reduce/)
})

test('v3.0.77 CLI rehearse-script outputs NLE rehearsal HTML with zero external CDN', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v377-'))
  try {
    const htmlOut = join(tmp, 'nle-rehearsal.html')
    const raw = execFileSync(process.execPath, [
      CLI_BIN, 'rehearse-script',
      '--script', 'Cut fast. Hold calm. Land strong.',
      '--duration', '6',
      '--out', htmlOut,
    ], { encoding: 'utf8' })
    const res = JSON.parse(raw)
    assert.equal(res.ok, true)
    const html = readFileSync(htmlOut, 'utf8')
    assert.match(html, /tabular-nums/)
    assert.match(html, /word-fill/)
    assert.match(html, /prefers-reduced-motion:\s*reduce/)
    assert.doesNotMatch(html, /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
