import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(__dirname, '../..')
const rootHtmlPath = resolve(repoRoot, 'ui/production-dashboard.html')
const pluginHtmlPath = resolve(repoRoot, 'dsh-creative-orchestrator/ui/production-dashboard.html')

function extractRenderAllBody(html) {
  const start = html.indexOf('function renderAll() {')
  assert.ok(start !== -1, 'renderAll() must exist in production-dashboard.html')
  const end = html.indexOf('\nfunction ', start + 1)
  const slice = end === -1 ? html.slice(start) : html.slice(start, end)
  return slice
}

test('Round 9: production-dashboard.html mirrors are identical and reference liveTasks instead of undeclared tasks', () => {
  const rootHtml = readFileSync(rootHtmlPath, 'utf8')
  const pluginHtml = readFileSync(pluginHtmlPath, 'utf8')
  assert.equal(rootHtml, pluginHtml, 'ui/production-dashboard.html copies must stay in sync')

  const renderAllSrc = extractRenderAllBody(rootHtml)
  assert.equal(/\btasks\.filter\(/.test(renderAllSrc), false, 'renderAll() must not reference undeclared tasks.filter()')
  assert.equal(/\bliveTasks\.filter\(/.test(renderAllSrc), true, 'renderAll() must filter liveTasks')
})

test('Round 9: renderAll() executes cleanly with zero ReferenceError and populates merged #taskList', () => {
  const html = readFileSync(rootHtmlPath, 'utf8')
  const renderAllSrc = extractRenderAllBody(html)
  // Cut cleanly right after the closing brace of renderAll()
  let depth = 0
  let endIdx = -1
  const openIdx = renderAllSrc.indexOf('{')
  for (let i = openIdx; i < renderAllSrc.length; i++) {
    if (renderAllSrc[i] === '{') depth++
    else if (renderAllSrc[i] === '}') {
      depth--
      if (depth === 0) { endIdx = i + 1; break }
    }
  }
  assert.ok(endIdx > 0, 'could not locate end of renderAll()')
  const fnCode = renderAllSrc.slice(0, endIdx)

  const elements = new Map()
  const getEl = (id) => {
    if (!elements.has(id)) {
      elements.set(id, {
        id,
        value: id === 'taskFilter' ? 'all' : id === 'projSort' ? 'updatedAt' : '',
        textContent: '',
        innerHTML: '',
        dataset: {},
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        style: {},
      })
    }
    return elements.get(id)
  }

  const sandbox = {
    $: getEl,
    document: { getElementById: getEl, querySelectorAll: () => [], querySelector: () => null },
    window: {},
    navigator: {},
    performance: { now: () => 0 },
    requestAnimationFrame: () => {},
    esc: (s) => String(s ?? ''),
    emptyCard: (m) => `<div class="empty">${m}</div>`,
    fmtTime: (t) => String(t ?? ''),
    renderAssistant: () => {},
    themeEngine: { getState: () => ({ a11y: { animationsEnabled: false } }) },
    state: {
      board: {
        counts: { total: 1, running: 1, awaitingApproval: 0 },
        tasks: [{ id: 'task-1', title: 'Board Task Alpha', status: 'running', progress: { completed: 1, total: 2, percent: 50 } }],
      },
      projects: [],
      jobs: [],
      renders: [{ outputName: 'clip-r9', status: 'completed', completedSegments: 2, totalSegments: 2, percent: 100 }],
      cliRuns: [{ id: 'cli-1', command: 'quick-mv', topic: 'demo', status: 'running', percent: 35 }],
      plugins: [],
      workflows: [],
      audio: [],
      diagnostics: null,
      doctor: null,
      harnessTasks: [],
      health: { port: 3000, nodeVersion: 'v18.20.4', memoryRssMb: 64, uptimeSec: 12 },
      projPage: 1,
      selectedTask: null,
    },
  }

  vm.runInNewContext(`${fnCode}\nrenderAll()`, sandbox, { filename: 'production-dashboard.html' })
  const taskListHtml = getEl('taskList').innerHTML
  assert.ok(taskListHtml.includes('Board Task Alpha'), 'board task should appear in #taskList')
  assert.ok(taskListHtml.includes('clip-r9'), 'render task should appear in #taskList')
  assert.ok(taskListHtml.includes('quick-mv'), 'cliRun task should appear in #taskList')
})
