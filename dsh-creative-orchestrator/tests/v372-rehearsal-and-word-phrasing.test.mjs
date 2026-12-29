import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

import {
  alignWordPhrasing,
  evaluateWordPhraseAtTime,
  buildInlineWordPhrasingScript,
} from '../lib/word-phrasing-sync.js'
import {
  buildTimedScriptRehearsal,
  buildRehearsalStageHtml,
} from '../lib/timed-script-rehearsal.js'

const __TEST_DIR = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(__TEST_DIR, '..')
const CLI_BIN = join(PKG_ROOT, 'bin', 'dsh-studio.mjs')

test('v3.0.72 new modules include clear third-party reference notice headers', () => {
  for (const rel of ['lib/word-phrasing-sync.js', 'lib/timed-script-rehearsal.js']) {
    const head = readFileSync(join(PKG_ROOT, rel), 'utf8').slice(0, 600)
    assert.match(head, /Third-party Reference Notice/i, `${rel} missing notice header`)
    assert.match(head, /\bMIT\b/, `${rel} missing MIT reference`)
    assert.match(head, /2026-12-29/, `${rel} missing date 2026-12-29`)
  }
})

test('v3.0.72 word-phrasing-sync enforces monotonic non-overlapping timings, breath phrases, and emphasis pulse bounds', () => {
  const words = [
    { text: 'Build', startSec: 0.0, endSec: 0.4, stress: 0.9 },
    { text: 'faster', startSec: 0.3, endSec: 0.7 }, // intentional overlap -> clamped monotonic
    { text: 'now.', startSec: 0.75, endSec: 1.1 },
    { text: 'Ship', startSec: 1.6, endSec: 2.0, stress: 1.0 }, // pause gap 0.5s >= 0.28s
    { text: 'cleanly', startSec: NaN, endSec: -1 }, // non-finite / negative -> safe fallback
  ]
  const alignment = alignWordPhrasing(words, { pauseSplitSec: 0.28 })
  assert.equal(alignment.wordCount, 5)
  assert.equal(alignment.phraseCount, 2)

  for (let i = 0; i < alignment.words.length; i += 1) {
    const w = alignment.words[i]
    assert.ok(Number.isFinite(w.startSec) && Number.isFinite(w.endSec))
    assert.ok(w.endSec > w.startSec)
    if (i > 0) {
      assert.ok(w.startSec >= alignment.words[i - 1].endSec, 'word timings must be monotonic non-overlapping')
    }
  }
  assert.ok(alignment.phrases[0].pauseAfterSec >= 0.28)

  const st0 = evaluateWordPhraseAtTime(alignment, 0.08)
  assert.equal(st0.activePhraseIndex, 0)
  assert.equal(st0.activeWord, 'Build')
  assert.ok(st0.emphasisPulse > 0 && st0.emphasisPulse <= 1)
  assert.equal(st0.visibleWords.length, 3)

  const stPause = evaluateWordPhraseAtTime(alignment, 1.35)
  assert.equal(stPause.activeWordIndex, -1)
  assert.equal(stPause.emphasisPulse, 0)

  const stScript = alignWordPhrasing('Hello world! Move fast.', { durationSec: 4, emphasisWords: ['fast'] })
  assert.equal(stScript.wordCount, 4)
  assert.equal(stScript.phraseCount, 2)
  assert.equal(stScript.words[3].stress, 1)

  const inlineScript = buildInlineWordPhrasingScript(
    alignWordPhrasing([{ text: '<script>a\u2028b&', startSec: 0, endSec: 0.5 }])
  )
  assert.doesNotMatch(inlineScript, /<script>/)
  assert.match(inlineScript, /\\u003cscript\\u003e/)
  assert.match(inlineScript, /\\u2028/)
})

test('v3.0.72 timed-script-rehearsal preserves manual overrides, flags pace windows, and renders zero-CDN pure-DOM HTML', () => {
  const pace = {
    durationSec: 8,
    cutCount: 3,
    cutDensityPerMin: 22.5,
    verdict: 'BALANCED',
    quietestWindow: { startSec: 0, endSec: 2, avgEnergy: 0.12 },
    busiestWindow: { startSec: 4, endSec: 6, avgEnergy: 0.9 },
    deadStretches: [{ startSec: 2, endSec: 4, durationSec: 2, avgEnergy: 0.04 }],
    energyCurve: [
      { startSec: 0, endSec: 2, avgEnergy: 0.12 },
      { startSec: 2, endSec: 4, avgEnergy: 0.04 },
      { startSec: 4, endSec: 6, avgEnergy: 0.9 },
      { startSec: 6, endSec: 8, avgEnergy: 0.45 },
    ],
  }
  const words = [
    { text: 'Intro.', startSec: 0.2, endSec: 1.4 },
    { text: 'Hold.', startSec: 2.2, endSec: 3.6 },
    { text: 'Drop!', startSec: 4.2, endSec: 5.8 },
    { text: 'End.', startSec: 6.2, endSec: 7.5 },
  ]
  const rehearsal = buildTimedScriptRehearsal({
    script: 'Agent draft script',
    words,
    durationSec: 8,
    pace,
    overrides: JSON.parse('{"title":"Manual Hero Title","durationSec":8,"emphasisWords":["Drop"],"__proto__":{"hacked":true}}'),
  })
  assert.equal(({}).hacked, undefined)
  assert.equal(rehearsal.title, 'Manual Hero Title')
  assert.ok(rehearsal.appliedOverrides.includes('title'))
  assert.ok(rehearsal.protectedOverrideFields.includes('__proto__'))

  const flags = rehearsal.scenes.map((s) => s.pacingFlag)
  assert.deepEqual(flags, ['quiet', 'dead-stretch', 'busy', 'balanced'])

  const html = buildRehearsalStageHtml(rehearsal)
  assert.doesNotMatch(html, /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i, 'must have zero external CDN')
  assert.doesNotMatch(html, /\.innerHTML\s*=/, 'must use pure DOM instead of innerHTML')

  // Parse inline script & run in restricted VM with mock DOM
  const match = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(match, 'rehearsal HTML must contain inline <script>')
  new vm.Script(match[1]) // syntax check

  const makeEl = () => ({
    style: {},
    textContent: '',
    className: '',
    value: '0',
    children: [],
    classList: { add: () => {}, remove: () => {} },
    replaceChildren() { this.children = [] },
    appendChild(c) { this.children.push(c) },
    insertBefore(c) { this.children.push(c) },
    addEventListener: () => {},
  })
  const els = new Map()
  const sandbox = {
    window: { location: { search: '?capture=1' } },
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

  assert.equal(typeof sandbox.window.renderRehearsalFrame, 'function')
  const f1 = sandbox.window.renderRehearsalFrame(4.5)
  assert.equal(f1.captureMode, true)
  assert.equal(f1.activeWord, 'Drop!')
  assert.equal(f1.pacingFlag, 'busy')
  assert.ok(els.get('phraseTrack').children.length >= 1)
})

test('v3.0.72 CLI rehearse-script writes rehearsal.html and rehearsal.json and blocks path traversal', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v372-'))
  try {
    const paceFile = join(tmp, 'pace.json')
    writeFileSync(paceFile, JSON.stringify({
      durationSec: 6,
      cutCount: 2,
      cutDensityPerMin: 20,
      verdict: 'BALANCED',
      quietestWindow: { startSec: 0, endSec: 2, avgEnergy: 0.2 },
      busiestWindow: { startSec: 4, endSec: 6, avgEnergy: 0.8 },
      deadStretches: [],
      energyCurve: [
        { startSec: 0, endSec: 2, avgEnergy: 0.2 },
        { startSec: 2, endSec: 4, avgEnergy: 0.5 },
        { startSec: 4, endSec: 6, avgEnergy: 0.8 },
      ],
    }), 'utf8')

    const htmlOut = join(tmp, 'rehearsal.html')
    const jsonOut = join(tmp, 'rehearsal.json')
    const raw = execFileSync(process.execPath, [
      CLI_BIN, 'rehearse-script',
      '--script', 'First scene. Second scene! Third punchline.',
      '--pace', paceFile,
      '--overrides', JSON.stringify({ title: 'CLI Rehearsal' }),
      '--duration', '6',
      '--out', htmlOut,
      '--json-out', jsonOut,
    ], { encoding: 'utf8' })

    const parsed = JSON.parse(raw)
    assert.equal(parsed.ok, true)
    assert.equal(parsed.title, 'CLI Rehearsal')
    assert.equal(parsed.outPath, htmlOut)
    assert.equal(parsed.jsonOutPath, jsonOut)
    assert.match(readFileSync(htmlOut, 'utf8'), /window\.renderRehearsalFrame/)
    const diskJson = JSON.parse(readFileSync(jsonOut, 'utf8'))
    assert.ok(diskJson.scenes.length >= 2)
    assert.ok(diskJson.appliedOverrides.includes('title'))

    // Traversal blocked
    assert.throws(() => {
      execFileSync(process.execPath, [
        CLI_BIN, 'rehearse-script',
        '--script', 'Hi.',
        '--out', '../escape.html',
      ], { encoding: 'utf8', stdio: 'pipe' })
    })
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
